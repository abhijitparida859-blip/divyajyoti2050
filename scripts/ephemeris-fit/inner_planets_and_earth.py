import swisseph as s, numpy as np, itertools, json, sys
r=np.pi/180; AS=3600/r
n=dict(me=2608.7903142,ve=1021.3285546,ea=628.3075849,ma=334.0612431,ju=52.9690965,sa=21.3299095,ur=7.4781599)
EL={'mercury':(2,[0.38709927,0.00000037,0.20563593,0.00001906,7.00497902,-0.00594749,252.25032350,149472.67411175,77.45779628,0.16047689,48.33076593,-0.12534081]),
'venus':(3,[0.72333566,0.00000390,0.00677672,-0.00004107,3.39467605,-0.00078890,181.97909950,58517.81538729,131.60246718,0.00268329,76.67984255,-0.27769418]),
'mars':(4,[1.52371034,0.00001847,0.09339410,0.00007882,1.84969142,-0.00813131,-4.55343205,19140.30268499,-23.94362959,0.44441088,49.55953891,-0.29257343])}
own={'mercury':'me','venus':'ve','mars':'ma','earth':'ea'}
A0,B0=s.julday(1899,1,1,0),s.julday(2152,1,1,0)
def kep(T,e):
    a0,da,e0,de,I0,dI,L0,dL,w0,dw,O0,dO=e
    a=a0+da*T; ec=e0+de*T; I=(I0+dI*T)*r; L=L0+dL*T; w=w0+dw*T; O=(O0+dO*T)*r
    M=((L-w)%360)*r; E=M.copy()
    for _ in range(15): E-=(E-ec*np.sin(E)-M)/(1-ec*np.cos(E))
    xp=a*(np.cos(E)-ec); yp=a*np.sqrt(1-ec*ec)*np.sin(E); W=w*r-O
    x=(np.cos(W)*np.cos(O)-np.sin(W)*np.sin(O)*np.cos(I))*xp+(-np.sin(W)*np.cos(O)-np.cos(W)*np.sin(O)*np.cos(I))*yp
    y=(np.cos(W)*np.sin(O)+np.sin(W)*np.cos(O)*np.cos(I))*xp+(-np.sin(W)*np.sin(O)+np.cos(W)*np.cos(O)*np.cos(I))*yp
    z=np.sin(W)*np.sin(I)*xp+np.cos(W)*np.sin(I)*yp
    R=np.sqrt(x*x+y*y+z*z); return np.arctan2(y,x),np.arcsin(z/R),R
FL=s.FLG_MOSEPH|s.FLG_HELCTR|s.FLG_J2000|s.FLG_TRUEPOS|s.FLG_NONUT|s.FLG_NOABERR|s.FLG_NOGDEFL
def swe(j,b): v=np.array([s.calc(x,b,FL)[0][:3] for x in j]); return v[:,0]*r,v[:,1]*r,v[:,2]
def earthmodel(T):
    M=(357.52911+35999.05029*T-.0001537*T*T)*r; return 1.000001018*(1-0.016708634*np.cos(M))
def data(name,j):
    T=(j-2451545)/36525
    if name=='earth':
        R=np.array([s.calc(x,0,s.FLG_MOSEPH|s.FLG_TRUEPOS)[0][2] for x in j]); return T,{'r':(R-earthmodel(T))*206265}
    b,e=EL[name]; m=kep(T,e); v=swe(j,b)
    return T,{'lon':((v[0]-m[0]+np.pi)%(2*np.pi)-np.pi)*AS,'lat':(v[1]-m[1])*AS,'r':(v[2]-m[2])*206265}
def cands(name):
    o=own[name]; c=set()
    for i in range(1,6): c.add(round(i*n[o],3))
    for p in n:
        if p==o: continue
        for i in range(-12,13):
            for k in range(-15,16):
                f=i*n[o]+k*n[p]
                if f>0.5 and abs(i+k)<=6: c.add(round(f,3))
    if name=='earth': c.add(7771.377)
    return sorted(c)
def X(T,sel,own1):
    c=[np.ones_like(T),T,T*T]
    for w in own1: c+=[T*np.cos(w*T),T*np.sin(w*T)]
    for w in sel: c+=[np.cos(w*T),np.sin(w*T)]
    return np.array(c).T
def fit(name,cut):
    j=np.arange(A0,B0,7.31); T,y=data(name,j); jc=np.arange(A0+3,B0,11.17); Tc,yc=data(name,jc)
    C=np.array(cands(name)); out={}
    for k in y:
        own1=[round(n[own[name]],3)]+([round(2*n[own[name]],3)] if name in('mercury','mars','earth') else [])
        sel=[]; 
        for it in range(20):
            A=X(T,sel,own1); w=np.linalg.lstsq(A,y[k],rcond=None)[0]; res=y[k]-A@w
            amp=np.array([2*abs(np.mean(res*np.exp(-1j*f*T))) for f in C])
            add=0
            for i in np.argsort(-amp):
                if amp[i]<cut or add>=5: break
                if all(abs(C[i]-q)>4 for q in sel): sel.append(C[i]); add+=1
            if not add: break
        A=X(T,sel,own1); w=np.linalg.lstsq(A,y[k],rcond=None)[0]
        e=yc[k]-X(Tc,sel,own1)@w
        print(name,k,'before rms %.2f max %.2f'%((yc[k]**2).mean()**.5,abs(yc[k]).max()),'after rms %.2f max %.2f'%((e**2).mean()**.5,abs(e).max()),'terms',len(sel))
        p=3; o=[]
        for q in own1: o.append([1,q,round(w[p],2),round(w[p+1],2)]); p+=2
        for q in sel: o.append([0,q,round(w[p],2),round(w[p+1],2)]); p+=2
        out[k]=dict(poly=[round(x,2) for x in w[:3]],terms=[[a,round(b,2),c,d] for a,b,c,d in o])
    return out
if __name__=='__main__':
    nm=sys.argv[1]; json.dump(fit(nm,float(sys.argv[2])),open(f'fit_{nm}.json','w'))
