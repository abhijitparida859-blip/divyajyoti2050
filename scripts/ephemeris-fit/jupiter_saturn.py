import sys,json,numpy as np
import inner_planets_and_earth as P, swisseph as s
from inner_planets_and_earth import r,AS,n
D=np.array(json.load(open('js.json'))); 
P.own.update(jupiter='ju',saturn='sa')
def cands(name):
    c=set()
    for a in range(-7,8):
        for b in range(-9,10):
            for u in range(-3,4):
                f=a*n['ju']+b*n['sa']+u*n['ur']
                if f>1: c.add(round(f,3))
    c|= {round(k*38.1330356-0*0,3) for k in (1,)}
    return sorted(c)
P.cands=cands
nm=sys.argv[1]; cut=float(sys.argv[2]); b,o={'jupiter':(5,1),'saturn':(6,4)}[nm]
def data(name,j):
    d=D[::2] if len(j)==1 else D[1::2]
    x,y,z=d[:,o],d[:,o+1],d[:,o+2]; R=np.sqrt(x*x+y*y+z*z); v=P.swe(d[:,0],b); T=(d[:,0]-2451545)/36525
    return T,{'lon':((v[0]-np.arctan2(y,x)+np.pi)%(2*np.pi)-np.pi)*AS,'lat':(v[1]-np.arcsin(z/R))*AS,'r':(v[2]-R)*206265/ (5.2 if nm=='jupiter' else 9.5)}
P.data=lambda name,j: data(name,[0] if j[0]==P.A0 else [0,0])
json.dump(P.fit(nm,cut),open(f'fit_{nm}.json','w'))
