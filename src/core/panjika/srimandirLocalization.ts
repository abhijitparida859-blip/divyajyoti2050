// ============================================================================
//  SRIMANDIR NITI (14), CHHAPANA BHOGA (56) & SACRED BESHA (32) LOCALIZATION
//  Guarantees pure Odia / Hindi / English rendering with ZERO Odia script leaks
//  when viewing Srimandir tabs in Hindi or English. (100% offline, ₹0 cost)
// ============================================================================
import type {
  ChhapanaBhogaItem,
  SrimandirBeshaInfo,
  SrimandirNiti,
} from './odia_calendar_engine';

type Lang = 'or' | 'hi' | 'en';

const NITI_I18N: Record<
  string,
  { timeHi: string; timeEn: string; sevakaHi: string; sevakaEn: string }
> = {
  dwaraphita: {
    timeHi: 'प्रातः 05:00',
    timeEn: '05:00 AM',
    sevakaHi: 'भितरच्छ महापात्र, तलिच्छ महापात्र, गोच्छिकार',
    sevakaEn: 'Bhitarchha Mahapatra, Talichha Mahapatra, Gochhikar',
  },
  mangala_alati: {
    timeHi: 'प्रातः 05:30',
    timeEn: '05:30 AM',
    sevakaHi: 'भितरच्छ एवं पति महापात्र',
    sevakaEn: 'Bhitarchha & Pati Mahapatra',
  },
  mailam: {
    timeHi: 'प्रातः 06:00',
    timeEn: '06:00 AM',
    sevakaHi: 'पशुपालक सेवक, खुंटिया',
    sevakaEn: 'Pashupalaka Sevaka, Khuntia',
  },
  abakasha: {
    timeHi: 'प्रातः 06:30',
    timeEn: '06:30 AM',
    sevakaHi: 'सुआर बड़ु, अमुणिया सुआर, तलिच्छ',
    sevakaEn: 'Suara Badu, Amunia Suara, Talichha',
  },
  roshahoma_surya: {
    timeHi: 'पूर्वाह्न 07:30',
    timeEn: '07:30 AM',
    sevakaHi: 'देउल पुरोहित, पूजापंडा',
    sevakaEn: 'Deula Purohita, Pujapanda',
  },
  dwarapala_puja: {
    timeHi: 'पूर्वाह्न 08:00',
    timeEn: '08:00 AM',
    sevakaHi: 'पूजापंडा सेवक',
    sevakaEn: 'Pujapanda Sevaka',
  },
  besha: {
    timeHi: 'पूर्वाह्न 08:15',
    timeEn: '08:15 AM',
    sevakaHi: 'पशुपालक, सिंगारी',
    sevakaEn: 'Pashupalaka, Singari',
  },
  gopal_ballav: {
    timeHi: 'पूर्वाह्न 09:00',
    timeEn: '09:00 AM',
    sevakaHi: 'पूजापंडा, वल्लभ जोगाणिया',
    sevakaEn: 'Pujapanda, Ballav Jogania',
  },
  sakala_dhupa: {
    timeHi: 'पूर्वाह्न 10:00',
    timeEn: '10:00 AM',
    sevakaHi: '3 पूजापंडा (जगन्नाथ, बलभद्र व सुभद्रा हेतु)',
    sevakaEn: '3 Pujapandas (for Jagannath, Balabhadra & Subhadra)',
  },
  bhogamandapa: {
    timeHi: 'पूर्वाह्न 11:30',
    timeEn: '11:30 AM',
    sevakaHi: 'सुआर महापात्र, पूजापंडा',
    sevakaEn: 'Suara Mahapatra, Pujapanda',
  },
  madhyanna_dhupa: {
    timeHi: 'अपराह्न 12:30',
    timeEn: '12:30 PM',
    sevakaHi: 'पूजापंडा, पत्रीबड़ु, सुआरबड़ु',
    sevakaEn: 'Pujapanda, Patribadu, Suarabadu',
  },
  sandhya_alati_dhupa: {
    timeHi: 'सायं 06:30 से 07:30',
    timeEn: '06:30 PM – 07:30 PM',
    sevakaHi: 'तलिच्छ महापात्र, पूजापंडा',
    sevakaEn: 'Talichha Mahapatra, Pujapanda',
  },
  badasimhara_besha: {
    timeHi: 'रात्रि 10:30',
    timeEn: '10:30 PM',
    sevakaHi: 'सिंगारी, पशुपालक, विमानबड़ु',
    sevakaEn: 'Singari, Pashupalaka, Bimanabadu',
  },
  pahuda: {
    timeHi: 'रात्रि 11:30',
    timeEn: '11:30 PM',
    sevakaHi: 'भितरच्छ, खुंटिया, पति महापात्र',
    sevakaEn: 'Bhitarchha, Khuntia, Pati Mahapatra',
  },
};

const BHOGA_I18N: Record<
  number,
  { ingHi: string; ingEn: string; sigHi: string; sigEn: string }
> = {
  1: { ingHi: 'मैदा, घी, चीनी की चाशनी', ingEn: 'Refined flour, ghee, sugar syrup', sigHi: 'कुरकुरी परतदार पारंपरिक श्रीमंदिर सूखी मिठाई।', sigEn: 'Crispy flaky layered temple dry sweet.' },
  2: { ingHi: 'आटा/मैदा, गाय का घी, इलायची, चीनी', ingEn: 'Wheat/refined flour, cow ghee, cardamom, sugar', sigHi: 'श्रीक्षेत्र का अत्यंत प्रसिद्ध परतदार महाप्रसाद।', sigEn: 'World-famous layered crispy Mahaprasad of Puri.' },
  3: { ingHi: 'मैदा, शुद्ध घी, चीनी', ingEn: 'Refined flour, pure ghee, sugar', sigHi: 'चौकोर मुलायम व मीठा पारंपरिक भोग।', sigEn: 'Square soft syrup-glazed temple sweet.' },
  4: { ingHi: 'सूजी/आटा, गुड़, कद्दूकस नारियल, काली मिर्च', ingEn: 'Semolina/flour, jaggery, grated coconut, black pepper', sigHi: 'नारियल भरावन वाला घी में तला पावन पीठा।', sigEn: 'Ghee-fried coconut-stuffed traditional Odia Pitha.' },
  5: { ingHi: 'चावल का आटा, गुड़, तिल', ingEn: 'Rice flour, jaggery, sesame seeds', sigHi: 'प्राचीन काल से अर्पित तिल-गुड़ का कुरकुरा पीठा।', sigEn: 'Ancient crisp jaggery and sesame rice cake.' },
  6: { ingHi: 'चावल का आटा, नारियल व छेना भरावन', ingEn: 'Rice flour, coconut & chhena stuffing', sigHi: 'भाप में पका कोमल व पवित्र पीठा।', sigEn: 'Soft steamed sacred rice dumpling.' },
  7: { ingHi: 'मैदा, दूध, सौंफ, चीनी चाशनी', ingEn: 'Flour, milk, fennel seeds, sugar syrup', sigHi: 'संध्या धूप में अर्पित महाप्रभु की प्रिय मिठाई।', sigEn: 'Beloved evening sweet offered during Sandhya Dhupa.' },
  8: { ingHi: 'गेहूँ का आटा, घी, जायफल', ingEn: 'Wheat flour, ghee, nutmeg', sigHi: 'श्रीमंदिर सुआर सेवकों द्वारा विशेष रूप से निर्मित।', sigEn: 'Signature delicacy crafted by Srimandir Suara servitors.' },
  9: { ingHi: 'बेसन, घी, चीनी, तरबूज के बीज', ingEn: 'Gram flour, ghee, sugar, melon seeds', sigHi: 'स्वादिष्ट बेसन व शुद्ध घी से निर्मित लड्डू।', sigEn: 'Rich aromatic gram-flour and ghee laddu.' },
  10: { ingHi: 'आटा, काली मिर्च, घी, खांड', ingEn: 'Wheat flour, black pepper, ghee, raw sugar', sigHi: 'काली मिर्च की सुगंध युक्त आयुर्वेदिक भोग।', sigEn: 'Spiced black-pepper Ayurvedic temple laddu.' },
  11: { ingHi: 'मूँग आटा, घी, केसर', ingEn: 'Moong dal flour, ghee, saffron', sigHi: 'पीले वसंत रंग का केसरिया मूँग लड्डू।', sigEn: 'Golden saffron-tinted spring moong laddu.' },
  12: { ingHi: 'मैदा, सेंधा नमक, घी, चीनी कोटिंग', ingEn: 'Flour, rock salt, ghee, crystallized sugar coating', sigHi: 'मीठी परत वाले कुरकुरे पारंपरिक खुरमा।', sigEn: 'Crunchy sugar-coated bite-sized dry sweet.' },
  13: { ingHi: 'उड़द दाल का आटा, घी, चीनी चाशनी', ingEn: 'Black gram batter, ghee, sugar syrup', sigHi: 'रसदार कोमल जलेबी सदृश पावन भोग।', sigEn: 'Juicy soft spiral jalebi-like temple offering.' },
  14: { ingHi: 'नारियल, गुड़, अदरक, काली मिर्च', ingEn: 'Coconut, jaggery, ginger, black pepper', sigHi: 'गोपाल वल्लभ भोग में अर्पित नारियल लड्डू।', sigEn: 'Spiced coconut laddu offered in Gopal Ballav breakfast.' },
  15: { ingHi: 'धान की खील, गुड़ पाग, सौंफ', ingEn: 'Puffed paddy rice, jaggery glaze, fennel', sigHi: 'प्रातःकाल का हल्का व प्रमुख महाप्रसाद।', sigEn: 'Light morning sweet puffed rice offering.' },
  16: { ingHi: 'मैदा, घी, खाने योग्य कपूर', ingEn: 'Flour, ghee, edible camphor', sigHi: 'नली सदृश गोल कुरकुरा पारंपरिक भोग।', sigEn: 'Crisp tubular camphor-scented sweet.' },
  17: { ingHi: 'चावल का आटा, घी, कमल आकार चाशनी', ingEn: 'Rice flour, ghee, lotus-shaped sugar glaze', sigHi: 'कमल की पंखुड़ियों के समान कलात्मक पीठा।', sigEn: 'Artistic lotus-petal shaped sweet cake.' },
  18: { ingHi: 'मूँग व उड़द दाल पेस्ट, घी, चीनी', ingEn: 'Moong & urad lentil paste, ghee, sugar', sigHi: 'चंद्रमा जैसी उज्ज्वल कोमल घी की मिठाई।', sigEn: 'Radiant soft lentil sweet fried in pure ghee.' },
  19: { ingHi: 'मैदा, घी, दूध', ingEn: 'Flour, ghee, milk', sigHi: 'स्वादिष्ट कुरकुरा पारंपरिक सूखा भोग।', sigEn: 'Crisp savory-sweet traditional temple biscuit.' },
  20: { ingHi: 'काला तिल, गन्ने का गुड़', ingEn: 'Black sesame seeds, sugarcane jaggery', sigHi: 'पौष व माघ मास का पवित्र तिल लड्डू।', sigEn: 'Sacred winter sesame-jaggery offering of Pausha & Magha.' },
  21: { ingHi: 'देसी अरवा चावल, पवित्र जल', ingEn: 'Unboiled heirloom rice, sacred temple water', sigHi: 'मिट्टी की हांडी में भाप पर पका मुख्य महाप्रसाद।', sigEn: 'Primary Mahaprasad rice steam-cooked in stacked earthen pots.' },
  22: { ingHi: 'अरवा चावल, घी, चीनी, लौंग, इलायची, हल्दी', ingEn: 'Aromatic rice, ghee, sugar, cloves, cardamom, turmeric', sigHi: 'सुगंधित राजसी मीठा केसरिया भात।', sigEn: 'Fragrant royal sweet golden saffron rice.' },
  23: { ingHi: 'बासमती/अरवा चावल, गाय का घी, तेजपत्ता', ingEn: 'Fragrant rice, cow ghee, bay leaf', sigHi: 'शुद्ध घृत मिश्रित सात्विक अन्न भोग।', sigEn: 'Pure cow-ghee infused aromatic steamed rice.' },
  24: { ingHi: 'चावल, मूँग दाल, घी, अदरक, हल्दी', ingEn: 'Rice, moong dal, ghee, ginger, turmeric', sigHi: 'सकाल धूप का प्रमुख राजभोग।', sigEn: 'Principal wholesome spiced khichdi of Sakala Dhupa.' },
  25: { ingHi: 'अरहर दाल, गुड़, घी, जीरा, अदरक', ingEn: 'Pigeon pea dal, jaggery, ghee, cumin, ginger', sigHi: 'गुड़ व घी के तड़के वाली प्रसिद्ध श्रीमंदिर दाल।', sigEn: 'Signature mildly sweet temple dal tempered with ghee.' },
  26: { ingHi: 'अरहर दाल, जल, सेंधा नमक, घी', ingEn: 'Pigeon pea dal, water, rock salt, ghee', sigHi: 'सरल, सात्विक व स्वादिष्ट पारंपरिक दाल।', sigEn: 'Wholesome sattvic pigeon-pea lentil stew.' },
  27: { ingHi: 'चना दाल, नारियल के टुकड़े, घी', ingEn: 'Bengal gram dal, coconut chunks, ghee', sigHi: 'नारियल युक्त गाढ़ी स्वादिष्ट चना दाल।', sigEn: 'Thick Bengal gram dal garnished with fresh coconut.' },
  28: { ingHi: 'भुनी मूँग दाल, अदरक, तेजपत्ता', ingEn: 'Roasted yellow moong dal, ginger, bay leaf', sigHi: 'सुपाच्य एवं पौष्टिक भुनी मूँग दाल।', sigEn: 'Light, digestible roasted yellow lentil soup.' },
  29: { ingHi: 'अरहर दाल, कच्चा केला, अरबी, परवल, घी, जीरा', ingEn: 'Toor dal, raw banana, taro, pointed gourd, ghee, roasted cumin', sigHi: 'ओडिशा का गौरव — दाल और मौसमी सब्जियों का अनुपम संगम।', sigEn: 'Pride of Odisha — nutritious lentil and heritage vegetable medley.' },
  30: { ingHi: 'मिश्रित सब्जियाँ, सरसों पेस्ट, घी, जीरा', ingEn: 'Seasonal vegetables, mustard paste, ghee, cumin', sigHi: 'सरसों व जीरे की सुगंध वाली पारंपरिक सब्जी।', sigEn: 'Traditional spiced vegetable curry in mustard-cumin gravy.' },
  31: { ingHi: 'पेठा, कच्चा केला, अरबी, शकरकंद', ingEn: 'Ash gourd, raw banana, taro root, sweet potato', sigHi: 'बिना तेल के शुद्ध घी में पकी मधुर सब्जी।', sigEn: 'Oil-free sweet heirloom root-vegetable temple curry.' },
  32: { ingHi: 'चौलाई/हरी पत्तेदार साग, घी, जीरा', ingEn: 'Amaranth greens, ghee, cumin', sigHi: 'भगवान जगन्नाथ का अत्यंत प्रिय साग भोग।', sigEn: 'Lord Jagannath’s beloved sattvic stir-fried greens.' },
  33: { ingHi: 'परवल, नारियल का दूध, शुद्ध घी', ingEn: 'Pointed gourd, coconut milk, pure ghee', sigHi: 'नारियल के दूध में पकी स्वादिष्ट परवल सब्जी।', sigEn: 'Pointed gourd simmered in creamy coconut milk.' },
  34: { ingHi: 'चालता (ओउ फल), गुड़, पंचफोरन', ingEn: 'Elephant apple (Ouu), jaggery, five-spice tempering', sigHi: 'प्राकृतिक खट्टे-मीठे स्वाद की पारंपरिक चटनी।', sigEn: 'Tangy-sweet traditional elephant-apple chutney.' },
  35: { ingHi: 'कच्चा आम, गुड़, भुना जीरा-मिर्च पाउडर', ingEn: 'Raw mango, jaggery, roasted cumin spice', sigHi: 'ग्रीष्म ऋतु में अर्पित शीतल आम खट्टा भोग।', sigEn: 'Cooling summer raw-mango sweet and tangy chutney.' },
  36: { ingHi: 'अन्न, मट्ठा/दही, अदरक, करी पत्ता, जीरा', ingEn: 'Cooked rice, churned curd, ginger, curry leaves, cumin', sigHi: 'ग्रीष्म व चंदन यात्रा का शीतल महाप्रसाद।', sigEn: 'Cooling curd-infused rice offered during summer Chandan Yatra.' },
  37: { ingHi: 'कद्दूकस अदरक, दही, सेंधा नमक', ingEn: 'Minced ginger, curd, rock salt', sigHi: 'पाचक व औषधीय गुणयुक्त विशेष रायता।', sigEn: 'Digestive spiced ginger-curd accompaniment.' },
  38: { ingHi: 'कच्चा केला, शुद्ध घी, जीरा', ingEn: 'Raw banana slices, cow ghee, cumin', sigHi: 'शुद्ध घी में सिके हुए कच्चे केले के टुकड़े।', sigEn: 'Crisp raw-banana medallions pan-roasted in pure ghee.' },
  39: { ingHi: 'देसी रतालू (खम्बा आलू), घी, हल्दी', ingEn: 'Purple yam (Khamba Alu), ghee, turmeric', sigHi: 'कंदमूल का सात्विक व पावन भाजा भोग।', sigEn: 'Yam fried in cow ghee, offered as bhaja bhoga.' },
  40: { ingHi: 'कच्चा कटहल, शुद्ध घी, मंदिर मसाला', ingEn: 'Tender jackfruit, ghee, temple spices', sigHi: 'वैशाख व ज्येष्ठ मास का विशेष राजभोग।', sigEn: 'Seasonal spring-summer tender jackfruit temple curry.' },
  41: { ingHi: 'सहजन फली, अरबी, राई मसाला', ingEn: 'Drumsticks, taro, mustard-spice paste', sigHi: 'सहजन व अरबी की पारंपरिक सुगंधित सब्जी।', sigEn: 'Aromatic drumstick and taro mustard curry.' },
  42: { ingHi: 'भीगी मूँग दाल पेस्ट, शुद्ध घी', ingEn: 'Soaked moong lentil batter, pure ghee', sigHi: 'शुद्ध घी में तले कुरकुरे मूँग वड़े।', sigEn: 'Crispy golden lentil fritters fried in pure ghee.' },
  43: { ingHi: 'ताज़ा छेना, चीनी, घी, इलायची, थोड़ी सूजी', ingEn: 'Fresh chhena (cottage cheese), sugar, ghee, cardamom, semolina', sigHi: 'साल के पत्तों में लपेटकर कोयले पर पकी विश्वप्रसिद्ध मिठाई।', sigEn: 'World-famous caramelized roasted cheese cake baked in sal leaves.' },
  44: { ingHi: 'छेना टिक्की, गाढ़ा केसरिया दूध, इलायची', ingEn: 'Flattened chhena patties, thickened saffron milk, cardamom', sigHi: 'गाढ़े केसर दूध में भीगा रसदार छेना भोग।', sigEn: 'Deep-fried chhena patties soaked in saffron cardamom milk.' },
  45: { ingHi: 'धीमी आँच पर पकी गाय के दूध की मलाई, चीनी', ingEn: 'Slow-simmered cow milk cream layers, sugar', sigHi: 'पुरी बड़ादांड की विश्वविख्यात मलाईदार रबड़ी।', sigEn: 'Rich slow-reduced creamy layered milk delicacy of Puri.' },
  46: { ingHi: 'छोटे छेना गोले, गाढ़ा मीठा दूध', ingEn: 'Mini chhena balls, thickened sweet milk', sigHi: 'क्षीर सागर में तैरते कोमल रसगुल्ले जैसा भोग।', sigEn: 'Delicate miniature cottage-cheese dumplings in sweet milk.' },
  47: { ingHi: 'दूध, गोविंदभोग चावल, चीनी, काजू, किशमिश', ingEn: 'Milk, Gobindabhog rice, sugar, cashews, raisins', sigHi: 'बड़ा शृंगार भोग में अर्पित अमृततुल्य खीर।', sigEn: 'Nectar-like rice kheer offered during night Badasimhara.' },
  48: { ingHi: 'ताज़ा छेना, शुद्ध घी, चीनी की चाशनी', ingEn: 'Fresh chhena, pure ghee, light sugar syrup', sigHi: 'अत्यंत कोमल व रसभरी पारंपरिक छेना मिठाई।', sigEn: 'Soft melt-in-mouth caramelized chhena sweet.' },
  49: { ingHi: 'दूध की मलाई की परतें, घी, चीनी', ingEn: 'Pure milk cream layers (malai), ghee, sugar', sigHi: 'केवल दूध की मलाई से बना दुर्लभ राजसी भोग।', sigEn: 'Rare aristocratic temple sweet crafted purely from milk cream.' },
  50: { ingHi: 'छेना, मैदा, घी, चीनी पाग', ingEn: 'Chhena, flour, ghee, sugar glaze', sigHi: 'घी में तली चपटी व स्वादिष्ट छेना मिठाई।', sigEn: 'Flattened ghee-fried sugar-glazed chhena delicacy.' },
  51: { ingHi: 'चंपा केला, गाढ़ा दूध, इलायची', ingEn: 'Ripe Champa banana, thickened milk, cardamom', sigHi: 'रात्रि पहुड़ से पूर्व अर्पित सुमधुर केला खीर।', sigEn: 'Sweet banana milk pudding offered before divine slumber.' },
  52: { ingHi: 'गाढ़ा दूध, छेना, पिस्ता', ingEn: 'Reduced milk solids, chhena, pistachios', sigHi: 'कोमल मलाई से निर्मित शाही लड्डू।', sigEn: 'Velvety royal milk-cream laddu.' },
  53: { ingHi: 'छेना गोले, हल्की चीनी चाशनी', ingEn: 'Soft chhena spheres, delicate sugar syrup', sigHi: 'रसगुल्ले सदृश कोमल व पावन छेना भोग।', sigEn: 'Soft spongy Rasagola-style chhena offering.' },
  54: { ingHi: 'मीठा दही, बेसन बूंदी, भुना जीरा', ingEn: 'Sweet curd, gram-flour boondi, roasted cumin', sigHi: 'मध्याह्न धूप में अर्पित शीतल दही भोग।', sigEn: 'Cooling spiced curd-boondi offering at midday feast.' },
  55: { ingHi: 'शुद्ध घी व छेना से निर्मित मीठा भरावन', ingEn: 'Pure ghee-enriched chhena sweet', sigHi: 'पौष्टिक दुग्ध एवं घृत निर्मित महाप्रसाद।', sigEn: 'Nourishing pure ghee and milk confection.' },
  56: { ingHi: 'ताज़ा मक्खन, सफेद मिश्री चूर्ण', ingEn: 'Fresh churned butter, powdered rock sugar', sigHi: 'बालगोपाल श्रीजगन्नाथ का अत्यंत प्रिय स्नेह भोग।', sigEn: 'Child Krishna’s most beloved fresh butter and sugar offering.' },
};

const BESHA_I18N: Record<
  string,
  {
    seasonHi: string;
    seasonEn: string;
    occasionHi: string;
    occasionEn: string;
    darshanHi: string;
    darshanEn: string;
    attireHi: string;
    attireEn: string;
    sigHi: string;
    sigEn: string;
  }
> = {
  suna_besha_bahuda: {
    seasonHi: 'वर्षा ऋतु', seasonEn: 'Monsoon',
    occasionHi: 'आषाढ़ शुक्ल एकादशी (बाहुड़ा एकादशी)', occasionEn: 'Ashadha Shukla Ekadashi (Bahuda Ekadashi)',
    darshanHi: 'अपराह्न 04:30 से रात्रि 11:30', darshanEn: '04:30 PM – 11:30 PM',
    attireHi: 'स्वर्ण आभूषण — श्रीपयर, श्रीभुज, किरीट, घघड़ा, कानफूल, चंद्र-सूर्य व मयूर चंद्रिका।',
    attireEn: 'Gold ornaments — golden hands, feet, crowns, necklaces, sun-moon emblems & peacock crest.',
    sigHi: 'बाहुड़ा यात्रा के बाद सिंहद्वार पर तीनों रथों पर श्रीजीउ का स्वर्णाभूषण सज्जित राजराजेश्वर दर्शन।',
    sigEn: 'Grand golden sovereign darshan atop the three chariots at Singhadwara after Bahuda Yatra.',
  },
  hati_besha: {
    seasonHi: 'ग्रीष्म ऋतु', seasonEn: 'Summer',
    occasionHi: 'ज्येष्ठ पूर्णिमा (देवस्नान पूर्णिमा)', occasionEn: 'Jyeshtha Purnima (Snana Purnima)',
    darshanHi: 'अपराह्न 03:30 से रात्रि 09:30', darshanEn: '03:30 PM – 09:30 PM',
    attireHi: 'गजमुख, स्वर्ण दंत, कर्ण कुंडल एवं सोल-वस्त्र से निर्मित दिव्य हस्ती शृंगार।',
    attireEn: 'Elephant-headed Ganesha mask, golden tusks, ear ornaments & hand-crafted sola-pith adornment.',
    sigHi: 'महाराष्ट्र के गणपति भक्त गणपति भट्ट की भक्ति में श्रीजगन्नाथ व बलभद्र ने स्नानवेदी पर गजानन रूप धरा।',
    sigEn: 'Commemorates Lord Jagannath appearing as Lord Ganesha on Snana Bedi for devotee Ganapati Bhatta.',
  },
  padma_besha: {
    seasonHi: 'शिशिर ऋतु', seasonEn: 'Late Winter',
    occasionHi: 'माघ अमावस्या / वसंत पंचमी पूर्व रात्रि', occasionEn: 'Magha Amavasya / Eve of Basanta Panchami',
    darshanHi: 'रात्रि 10:00 (बड़ा शृंगार से प्रभात तक)', darshanEn: '10:00 PM (Badasimhara till Dawn)',
    attireHi: 'शतदल कमल पुष्प, सोल निर्मित कमलवन, हंस, बगुले व कदंब कलियाँ।',
    attireEn: 'Hundred-petaled lotus blossoms, crafted lotus pond backdrop, swans & kadamba buds.',
    sigHi: 'भक्त मनोहर दास की कमल भक्ति की स्मृति में रत्नसिंहासन दिव्य कमल सरोवर बन जाता है।',
    sigEn: 'Transforms the Ratna Singhasana into a heavenly lotus lake honoring devotee Manohar Das.',
  },
  gajauddharana_besha: {
    seasonHi: 'शिशिर ऋतु', seasonEn: 'Late Winter',
    occasionHi: 'माघ पूर्णिमा (अगिरा पूर्णिमा)', occasionEn: 'Magha Purnima',
    darshanHi: 'अपराह्न 03:00 से रात्रि 08:00', darshanEn: '03:00 PM – 08:00 PM',
    attireHi: 'गरुड़ारूढ़ चतुर्भुज नारायण, शंख-चक्र-गदा-पद्म तथा गज व ग्राह (मगरमच्छ) आकृतियाँ।',
    attireEn: 'Four-armed Lord Vishnu on Garuda bearing conch-discus-mace-lotus, with elephant & crocodile motifs.',
    sigHi: 'श्रीमद्भागवत की गजेंद्र मोक्षण लीला की स्मृति में भक्त-रक्षक श्रीहरि का अभय दर्शन।',
    sigEn: 'Celebrates the Bhagavata Purana Gajendra Moksha episode of Lord Vishnu rescuing the elephant devotee.',
  },
  rajarajeshwara_besha: {
    seasonHi: 'हेमंत ऋतु', seasonEn: 'Pre-Winter',
    occasionHi: 'कार्तिक पूर्णिमा (रास पूर्णिमा)', occasionEn: 'Kartika Purnima',
    darshanHi: 'अपराह्न 04:00 से रात्रि 11:00', darshanEn: '04:00 PM – 11:00 PM',
    attireHi: 'रत्नसिंहासन पर संपूर्ण स्वर्ण आभूषण, राजसी खड्ग, ढाल एवं स्वर्ण किरीट।',
    attireEn: 'Full gold regalia inside the sanctum with royal sword, shield & jeweled golden crown.',
    sigHi: 'पावन कार्तिक पंचुक समापन पर महाप्रभु का चक्रवर्ती राजाधिराज स्वरूप।',
    sigEn: 'Supreme Emperor golden adornment concluding the sacred Kartika Panchuka austerity.',
  },
  radha_damodara_besha: {
    seasonHi: 'शरद ऋतु', seasonEn: 'Autumn',
    occasionHi: 'आश्विन शुक्ल एकादशी से कार्तिक शुक्ल दशमी (1 माह)', occasionEn: 'Ashwina Shukla Ekadashi to Kartika Shukla Dashami (1 Month)',
    darshanHi: 'मध्याह्न धूप के बाद से संध्या तक', darshanEn: 'After Midday Dhupa till Evening',
    attireHi: 'त्रिकच्छ वस्त्र, स्वर्ण वंशी, कदंब पुष्प चूल एवं सुंदर मथामणि।',
    attireEn: 'Traditional Trikachha dhoti, golden flute, kadamba floral crest & sparkling forehead jewel.',
    sigHi: 'कार्तिक व्रत के दौरान श्रीकृष्ण की मधुर दामोदर लीला का एक माह व्यापी दिव्य शृंगार।',
    sigEn: 'Month-long Radha-Damodara adornment cherished by Kartika Vrata devotees.',
  },
  lakshmi_narayana_besha: {
    seasonHi: 'हेमंत ऋतु', seasonEn: 'Pre-Winter',
    occasionHi: 'कार्तिक शुक्ल एकादशी (पंचुक प्रथम दिन)', occasionEn: 'Kartika Shukla Ekadashi (Panchuka Day 1)',
    darshanHi: 'अपराह्न 02:00 से रात्रि 10:30', darshanEn: '02:00 PM – 10:30 PM',
    attireHi: 'स्वर्ण शंख, चक्र, हल, मूसल, रत्न किरीट एवं रेशमी पाटवस्त्र।',
    attireEn: 'Golden conch, discus, plough, mace, jeweled crown & sacred silk robes.',
    sigHi: 'पंचुक व्रत के प्रथम दिन श्रीजगन्नाथ नारायण एवं बलभद्र वासुदेव रूप में दर्शन देते हैं।',
    sigEn: 'Opening Panchuka day darshan of Lord Jagannath as Lakshmi Narayana.',
  },
  bankachuda_besha: {
    seasonHi: 'हेमंत ऋतु', seasonEn: 'Pre-Winter',
    occasionHi: 'कार्तिक शुक्ल द्वादशी (पंचुक द्वितीय दिन)', occasionEn: 'Kartika Shukla Dwadashi (Panchuka Day 2)',
    darshanHi: 'अपराह्न 02:00 से रात्रि 10:30', darshanEn: '02:00 PM – 10:30 PM',
    attireHi: 'मस्तक के दाहिनी ओर झुका स्वर्ण चूल, चंद्रिका एवं कदंब पुष्प।',
    attireEn: 'Signature tilted golden topknot (Bankachuda) leaning right with peacock-moon crest & kadamba flowers.',
    sigHi: 'श्रीकृष्ण की मनमोहक गोपलीला के बांके चूल मंडित स्वरूप का दर्शन।',
    sigEn: 'Enchanting Vrindavana cowherd crown posture of Sri Krishna.',
  },
  tribikrama_besha: {
    seasonHi: 'हेमंत ऋतु', seasonEn: 'Pre-Winter',
    occasionHi: 'कार्तिक शुक्ल त्रयोदशी (पंचुक तृतीय दिन)', occasionEn: 'Kartika Shukla Trayodashi (Panchuka Day 3)',
    darshanHi: 'अपराह्न 02:00 से रात्रि 10:30', darshanEn: '02:00 PM – 10:30 PM',
    attireHi: 'दोनों ओर स्वर्ण कदंब कलिकाएँ, आड़किया चूल एवं सुगंधित पुष्पमाला।',
    attireEn: 'Twin golden kadamba buds, Adakia crest ornament & fragrant floral garlands.',
    sigHi: 'तीन पग में संपूर्ण ब्रह्मांड मापने वाले वामन-त्रिविक्रम अवतार की पावन स्मृति।',
    sigEn: 'Honors Lord Trivikrama measuring the three worlds in three cosmic strides.',
  },
  lakshmi_nrusimha_besha: {
    seasonHi: 'हेमंत ऋतु', seasonEn: 'Pre-Winter',
    occasionHi: 'कार्तिक शुक्ल चतुर्दशी (पंचुक चतुर्थ दिन)', occasionEn: 'Kartika Shukla Chaturdashi (Panchuka Day 4)',
    darshanHi: 'अपराह्न 02:00 से रात्रि 10:30', darshanEn: '02:00 PM – 10:30 PM',
    attireHi: 'डालिकिया स्वर्ण चूल, अभय मुद्रा एवं शंख-चक्र धारण।',
    attireEn: 'Dalikia golden crown crest, fearless Abhaya posture & sacred conch-discus.',
    sigHi: 'भक्त प्रह्लाद की रक्षा कर शांत लक्ष्मी-नृसिंह रूप में दिव्य अभय वरदान।',
    sigEn: 'Serene Lakshmi-Narasimha form granting fearlessness and divine protection.',
  },
  nagarjuna_besha: {
    seasonHi: 'हेमंत ऋतु', seasonEn: 'Pre-Winter',
    occasionHi: 'कार्तिक मल पंचुक (अत्यंत दुर्लभ योग)', occasionEn: 'Rare 6-Day Kartika Panchuka (Mala Tithi)',
    darshanHi: 'दुर्लभ योग पर संपूर्ण दिवस', darshanEn: 'Full Day (Extremely Rare Occasion)',
    attireHi: 'प्राचीन धनुष, बाण, ढाल, तलवार, बाघछाल, पगड़ी व युद्ध कवच।',
    attireEn: 'Ancient bows, arrows, shields, swords, warrior turban, tiger-skin motifs & battle armor.',
    sigHi: 'महाभारत के वीर अर्जुन व पुत्र नागार्जुन की स्मृति में दशकों में एक बार होने वाला दिव्य योद्धा वेश।',
    sigEn: 'Rare warrior attire occurring only once in decades when Panchuka spans six days.',
  },
  bamana_besha: {
    seasonHi: 'वर्षा ऋतु', seasonEn: 'Monsoon',
    occasionHi: 'भाद्रपद शुक्ल द्वादशी (सुनिआँ दिवस)', occasionEn: 'Bhadraba Shukla Dwadashi (Sunia Day)',
    darshanHi: 'अपराह्न 02:30 से रात्रि 08:30', darshanEn: '02:30 PM – 08:30 PM',
    attireHi: 'छोटा छाता, कुश आसन, कमंडलु, दंड व बटु ब्राह्मण वस्त्र।',
    attireEn: 'Small ceremonial umbrella, water pot (kamandalu), staff & young Brahmin robes.',
    sigHi: 'राजा बलि के अभिमान शमन हेतु वामन अवतार लीला; सुनिआँ से नवीन अंक गणना प्रारंभ होती है।',
    sigEn: 'Commemorates Vamana Avatar and marks Sunia, the Odia Royal Anka New Year.',
  },
  kaliyadalan_besha: {
    seasonHi: 'वर्षा ऋतु', seasonEn: 'Monsoon',
    occasionHi: 'भाद्रपद कृष्ण एकादशी', occasionEn: 'Bhadraba Krishna Ekadashi',
    darshanHi: 'अपराह्न 03:00 से रात्रि 09:00', darshanEn: '03:00 PM – 09:00 PM',
    attireHi: 'सप्तफणा कालिया नाग के मस्तक पर नृत्यरत श्रीकृष्ण की दिव्य मुद्रा।',
    attireEn: 'Lord Krishna dancing gracefully atop the seven-hooded serpent Kaliya.',
    sigHi: 'यमुना से विषधर कालिया नाग का दमन कर ब्रजवासियों को अभय देने की लीला।',
    sigEn: 'Depicts Sri Krishna subduing serpent Kaliya in the Yamuna river.',
  },
  pralambasura_badha_besha: {
    seasonHi: 'वर्षा ऋतु', seasonEn: 'Monsoon',
    occasionHi: 'भाद्रपद कृष्ण द्वादशी', occasionEn: 'Bhadraba Krishna Dwadashi',
    darshanHi: 'अपराह्न 03:00 से रात्रि 09:00', darshanEn: '03:00 PM – 09:00 PM',
    attireHi: 'प्रभु बलभद्र द्वारा असुर के कंधे पर बैठकर संहार करने की वीर मुद्रा।',
    attireEn: 'Heroic portrayal of Lord Balabhadra vanquishing demon Pralambasura.',
    sigHi: 'प्रभु बलराम द्वारा प्रलंबासुर के विनाश व ग्वालबालों की रक्षा की स्मृति।',
    sigEn: 'Honors Lord Balarama’s victory over demon Pralambasura to save the cowherd boys.',
  },
  krishna_balaram_besha: {
    seasonHi: 'वर्षा ऋतु', seasonEn: 'Monsoon',
    occasionHi: 'भाद्रपद कृष्ण त्रयोदशी', occasionEn: 'Bhadraba Krishna Trayodashi',
    darshanHi: 'अपराह्न 03:00 से रात्रि 09:00', darshanEn: '03:00 PM – 09:00 PM',
    attireHi: 'कृष्ण-बलराम का ग्वाल वेश, हाथ में लाठी, सींगी व कंधे पर छींका।',
    attireEn: 'Pastoral cowherd attire with bamboo staff, horn & rustic shoulder sling.',
    sigHi: 'दोनों भाइयों की ब्रजधाम में गोचारण लीला एवं अनुपम भ्रातृप्रेम की स्मृति।',
    sigEn: 'Celebrates the brotherly pastoral adventures of Krishna and Balarama in Vrindavana.',
  },
  raja_besha: {
    seasonHi: 'शरद ऋतु', seasonEn: 'Autumn',
    occasionHi: 'आश्विन शुक्ल दशमी (विजयादशमी)', occasionEn: 'Ashwina Shukla Dashami (Vijaya Dashami)',
    darshanHi: 'अपराह्न 04:00 से रात्रि 10:30', darshanEn: '04:00 PM – 10:30 PM',
    attireHi: 'राजसी स्वर्ण धनुष-बाण, खड्ग, किरीट एवं विजय वस्त्र।',
    attireEn: 'Royal golden bow-arrow, ceremonial sword, crown & victory attire.',
    sigHi: 'असत्य पर सत्य की विजय व आयुध पूजा के पश्चात जगत के नाथ का सम्राट रूप।',
    sigEn: 'Emperor attire celebrating triumph of Dharma on Dussehra after Ayudha Puja.',
  },
  chandan_besha: {
    seasonHi: 'ग्रीष्म ऋतु', seasonEn: 'Summer',
    occasionHi: 'वैशाख शुक्ल तृतीया से 42 दिन (अक्षय तृतीया)', occasionEn: 'Akshaya Tritiya (42 Days)',
    darshanHi: 'संध्या आरती से रात्रि तक', darshanEn: 'After Sandhya Alati till Night',
    attireHi: 'श्रीअंग पर शीतल सुगंधित चंदन लेपन, कपूर, केसर एवं पुष्प चूल।',
    attireEn: 'Cooling sandalwood paste infused with camphor, saffron & fragrant jasmine crests.',
    sigHi: 'ग्रीष्म ताप से शीतलता हेतु 21 दिन बाहरी एवं 21 दिन भीतरी चंदन यात्रा।',
    sigEn: '42-day summer cooling ritual comprising 21 days Bahara and 21 days Bhitara Chandan Yatra.',
  },
  shraddha_besha: {
    seasonHi: 'हेमंत ऋतु', seasonEn: 'Pre-Winter',
    occasionHi: 'मार्गशीर्ष कृष्ण प्रतिपदा से तृतीया (देवदीपावली)', occasionEn: 'Margashirsha Krishna 1–3 (Deva Deepavali)',
    darshanHi: 'संध्या धूप से रात्रि पहुड़ तक', darshanEn: 'Sandhya Dhupa till Ratri Pahuda',
    attireHi: 'श्वेत पाटवस्त्र, उत्तरीय, कुश अंगूठी एवं पितृतर्पण वेश।',
    attireEn: 'Pure white silk robes, sacred kusha grass ring & traditional ancestral-rite attire.',
    sigHi: 'महाप्रभु अपने माता-पिता अदिति-कश्यप, कौशल्या-दशरथ, देवकी-वसुदेव व यशोदा-नंद को पिंडदान करते हैं।',
    sigEn: 'Unique rite where Lord Jagannath offers ancestral prayers to His earthly parents across incarnations.',
  },
  nabanka_besha: {
    seasonHi: 'हेमंत ऋतु', seasonEn: 'Pre-Winter',
    occasionHi: 'धनु संक्रांति पूर्व संध्या', occasionEn: 'Eve of Dhanu Sankranti',
    darshanHi: 'सायं 06:00 से रात्रि 10:00', darshanEn: '06:00 PM – 10:00 PM',
    attireHi: 'नौ खंड पाटवस्त्र, नौ प्रकार की पुष्पमालाएँ एवं नवांक सज्जा।',
    attireEn: 'Nine folded silk vestments & nine varieties of fragrant flower garlands.',
    sigHi: 'धनु मुआँ भोग से पूर्व सूर्य के धनु राशि प्रवेश के उपलक्ष्य में दिव्य शृंगार।',
    sigEn: 'Auspicious eve adornment welcoming Sun’s entry into Sagittarius (Dhanu Sankranti).',
  },
  makara_chula_besha: {
    seasonHi: 'शिशिर ऋतु', seasonEn: 'Late Winter',
    occasionHi: 'मकर संक्रांति', occasionEn: 'Makara Sankranti',
    darshanHi: 'अपराह्न 12:00 से सायं 07:00', darshanEn: '12:00 PM – 07:00 PM',
    attireHi: 'मकर चूल पुष्प शृंगार, स्वर्ण किरीट एवं मकर चावल का विशेष भोग।',
    attireEn: 'Tall Makara Chula floral crown, golden regalia & special Makara Chaula harvest offering.',
    sigHi: 'उत्तरायण पुण्यकाल में सूर्य के मकर प्रवेश व नवीन धान का पावन नैवेद्य।',
    sigEn: 'Celebrates Uttarayana solar solstice with fresh harvest rice offerings.',
  },
  ghodalagi_besha: {
    seasonHi: 'शीत / शिशिर ऋतु', seasonEn: 'Winter',
    occasionHi: 'ओढ़ण षष्ठी से वसंत पंचमी तक', occasionEn: 'Odhana Shashthi to Basanta Panchami',
    darshanHi: 'दैनिक संध्या आरती से प्रभात तक', darshanEn: 'Daily from Sandhya Alati till Dawn',
    attireHi: 'वार के अनुसार सात रंगों के ऊनी व रेशमी शीतवस्त्र (घोड़)।',
    attireEn: 'Weekday color-coded warm winter silk and velvet cloaks (Ghoda).',
    sigHi: 'शीतकाल में श्रीजीउ को ठंड से सुरक्षित रखने हेतु सप्तरंगी शीतवस्त्र धारण।',
    sigEn: 'Cozy winter robes draped daily according to weekday planetary colors.',
  },
  jamalagi_besha: {
    seasonHi: 'वसंत ऋतु', seasonEn: 'Spring',
    occasionHi: 'वसंत पंचमी से दोल पूर्णिमा तक', occasionEn: 'Basanta Panchami to Dola Purnima',
    darshanHi: 'संध्या धूप के पश्चात', darshanEn: 'After Sandhya Dhupa',
    attireHi: 'सूती व रेशमी घेरेदार जामा एवं स्वर्ण कटिसूत्र।',
    attireEn: 'Light tailored cotton-silk tunic (Jama) with golden waist girdle.',
    sigHi: 'शीत कम होने और वसंत के आगमन का सूचक हल्का पारंपरिक जामा वेश।',
    sigEn: 'Marks transition from winter cloaks to light spring vestments.',
  },
  banabhoji_besha: {
    seasonHi: 'वर्षा ऋतु', seasonEn: 'Monsoon',
    occasionHi: 'भाद्रपद कृष्ण दशमी', occasionEn: 'Bhadraba Krishna Dashami',
    darshanHi: 'अपराह्न 03:00 से रात्रि 08:00', darshanEn: '03:00 PM – 08:00 PM',
    attireHi: 'वनभोज हेतु प्रस्थान करते श्रीकृष्ण-बलराम की सज्जा, हाथ में मलाई व नवनीत।',
    attireEn: 'Forest-picnic adornment of Krishna and Balarama holding fresh butter & cream.',
    sigHi: 'वृंदावन में सखाओं संग वनभोज आनंद की मधुर झाँकी।',
    sigEn: 'Evokes Krishna’s joyful forest picnic with cowherd friends in Vrindavana.',
  },
  kolibika_besha: {
    seasonHi: 'वर्षा ऋतु', seasonEn: 'Monsoon',
    occasionHi: 'भाद्रपद कृष्ण एकादशी संध्या', occasionEn: 'Bhadraba Krishna Ekadashi Evening',
    darshanHi: 'सायं 05:00 से रात्रि 09:00', darshanEn: '05:00 PM – 09:00 PM',
    attireHi: 'बेर बेचने वाली वृद्धा माता संग श्रीकृष्ण की मनमोहक झाँकी।',
    attireEn: 'Charming scene of child Krishna bartering jewels for fruit with an elderly vendor.',
    sigHi: 'भक्तिपूर्वक दिए गए बेर के बदले श्रीकृष्ण ने वृद्धा की टोकरी रत्नों से भर दी थी।',
    sigEn: 'Celebrates Krishna filling a fruit-seller’s basket with priceless gems for her devotion.',
  },
  chitalagi_besha: {
    seasonHi: 'वर्षा ऋतु', seasonEn: 'Monsoon',
    occasionHi: 'श्रावण अमावस्या (चितालागि अमावस्या)', occasionEn: 'Shravana Amavasya (Chitalagi Amavasya)',
    darshanHi: 'संध्या धूप से रात्रि पहुड़ तक', darshanEn: 'Sandhya Dhupa till Ratri Pahuda',
    attireHi: 'स्वर्ण चिता (रत्नजड़ित तिलक), श्रीपयर, श्रीभुज एवं किरीट आभूषण।',
    attireEn: 'Gem-studded golden forehead emblem (Chita) restored by Daitapati servitors.',
    sigHi: 'रथ यात्रा के बाद श्रावण अमावस्या पर श्रीजीउ के ललाट पर पुनः रत्नजड़ित चिता स्थापित होती है।',
    sigEn: 'Sacred restoration of the jeweled golden forehead emblem after Rath Yatra.',
  },
  badasinghara_besha: {
    seasonHi: 'सर्व ऋतु (नित्य)', seasonEn: 'All Seasons (Daily)',
    occasionHi: 'प्रतिदिन रात्रि 10:30 (दैनिक नीति)', occasionEn: 'Daily at 10:30 PM (Nightly Ritual)',
    darshanHi: 'रात्रि 10:30 से 11:15', darshanEn: '10:30 PM – 11:15 PM',
    attireHi: 'गीतगोविंद खंडुआ पाटवस्त्र, सुगंधित कनेर, मल्लिका, टगर व तुलसी माला।',
    attireEn: 'Geetagovinda-inscribed silk drapes, fragrant jasmine-oleander garlands & tulsi wreaths.',
    sigHi: 'शयन से पूर्व जयदेव के गीतगोविंद गायन व दिव्य पुष्प शृंगार के साथ प्रभु पहुड़ते हैं।',
    sigEn: 'Nightly floral bedtime adornment accompanied by Jayadeva’s Geetagovinda recitation.',
  },
  rahurekhalagi_besha: {
    seasonHi: 'वर्षा ऋतु', seasonEn: 'Monsoon',
    occasionHi: 'भाद्रपद कृष्ण पंचमी (रेखा पंचमी)', occasionEn: 'Bhadraba Krishna Panchami (Rekha Panchami)',
    darshanHi: 'संध्या आरती से रात्रि पहुड़ तक', darshanEn: 'Sandhya Alati till Ratri Pahuda',
    attireHi: 'श्रीमुख पर स्वर्ण राहु-रेखा आभूषण, चंद्र-सूर्य चिह्न एवं किरीट।',
    attireEn: 'Golden Rahu-Rekha aura frame around the sacred face with sun-moon emblems.',
    sigHi: 'ग्रहण दोष निवारण व ग्रह शांति के लिए राहु-रेखा स्थापन विशेष महत्व रखता है।',
    sigEn: 'Sacred mounting of the golden Rahu-Rekha emblem symbolizing planetary harmony.',
  },
  dola_purnima_suna_besha: {
    seasonHi: 'वसंत ऋतु', seasonEn: 'Spring',
    occasionHi: 'फाल्गुन पूर्णिमा (दोल पूर्णिमा)', occasionEn: 'Phalguna Purnima (Dola Purnima)',
    darshanHi: 'अपराह्न 03:30 से रात्रि 11:00', darshanEn: '03:30 PM – 11:00 PM',
    attireHi: 'स्वर्ण आभूषण, फगु चूल, अबीर-चंदन एवं दोल विमान सज्जा।',
    attireEn: 'Golden ornaments, festive abir-sandalwood marks & spring swing regalia.',
    sigHi: 'नवीन पंचांग पठन, वसंत उत्सव एवं दोलवेदी पर राधाकृष्ण विहार।',
    sigEn: 'Traditional reading of the new year Panjika and grand spring Holi celebration.',
  },
  pushyabhisheka_suna_besha: {
    seasonHi: 'शिशिर ऋतु', seasonEn: 'Late Winter',
    occasionHi: 'पौष पूर्णिमा (पुष्याभिषेक)', occasionEn: 'Pausha Purnima (Pushyabhisheka)',
    darshanHi: 'अपराह्न 03:30 से रात्रि 10:30', darshanEn: '03:30 PM – 10:30 PM',
    attireHi: 'राजाधिराज स्वर्ण किरीट, स्वर्ण छत्र, चामर एवं रत्न आभूषण।',
    attireEn: 'Coronation golden crown, royal parasol, yak-tail whisks & jeweled regalia.',
    sigHi: 'महाप्रभु का राज्याभिषेक महोत्सव एवं सार्वभौम सम्राट स्वरूप दर्शन।',
    sigEn: 'Annual royal coronation festival celebrating Lord Jagannath as Cosmic Sovereign.',
  },
  raghunatha_besha: {
    seasonHi: 'वसंत ऋतु', seasonEn: 'Spring',
    occasionHi: 'चैत्र शुक्ल नवमी (रामनवमी)', occasionEn: 'Chaitra Shukla Navami (Rama Navami)',
    darshanHi: 'अपराह्न 03:00 से रात्रि 09:30', darshanEn: '03:00 PM – 09:30 PM',
    attireHi: 'श्रीरामचंद्र स्वरूप धनुर्धारी सज्जा, स्वर्ण किरीट, धनुष-बाण व राजसी आभूषण।',
    attireEn: 'Sri Ramachandra archer regalia with golden crown, bow, arrows & royal jewels.',
    sigHi: 'रामनवमी पर श्रीजगन्नाथ मर्यादा पुरुषोत्तम श्रीरामचंद्र के रघुनाथ वेश में दर्शन देते हैं।',
    sigEn: 'Rama Navami darshan depicting Lord Jagannath as Sri Ramachandra.',
  },
  dhadi_besha: {
    seasonHi: 'हेमंत ऋतु', seasonEn: 'Pre-Winter',
    occasionHi: 'मार्गशीर्ष शुक्ल एकादशी', occasionEn: 'Margashirsha Shukla Ekadashi',
    darshanHi: 'संध्या आरती से रात्रि पहुड़ तक', darshanEn: 'Sandhya Alati till Ratri Pahuda',
    attireHi: 'ढाल, तलवार, धनुष-बाण, स्वर्ण मुकुट एवं वीरभाव युद्ध सज्जा।',
    attireEn: 'Ceremonial shield, sword, bow-arrows, golden helmet & heroic warrior attire.',
    sigHi: 'अधर्म के विनाश व धर्म स्थापना के प्रतीक रूप में श्रीजगन्नाथ का योद्धा स्वरूप।',
    sigEn: 'Heroic warrior attire symbolizing protection of Dharma and triumph over evil.',
  },
  suna_besha_niladribije: {
    seasonHi: 'वर्षा ऋतु', seasonEn: 'Monsoon',
    occasionHi: 'आषाढ़ शुक्ल त्रयोदशी (नीलाद्रि बिजे)', occasionEn: 'Ashadha Shukla Trayodashi (Niladri Bije)',
    darshanHi: 'अपराह्न 04:00 से रात्रि 11:30', darshanEn: '04:00 PM – 11:30 PM',
    attireHi: 'स्वर्ण आभूषण, श्रीपयर, श्रीभुज, स्वर्ण किरीट व मंगल वस्त्र।',
    attireEn: 'Full golden ornaments welcoming the Lords back to the Ratna Singhasana.',
    sigHi: 'नीलाद्रि बिजे पर महाप्रभु श्रीमंदिर में पुनः प्रवेश करते हैं तथा माता लक्ष्मी संग मधुर मिलन होता है।',
    sigEn: 'Joyous return of the deities to Srimandir sanctum and Rasagola reconciliation with Goddess Lakshmi.',
  },
};

export function localizeSrimandirNiti(
  niti: SrimandirNiti,
  lang: Lang
): { timeApprox: string; sevaka: string } {
  if (lang === 'or') {
    return { timeApprox: niti.timeApprox, sevaka: niti.sevakaOr };
  }
  const hit = NITI_I18N[niti.id];
  if (lang === 'hi') {
    return {
      timeApprox: hit?.timeHi || `क्रम ${niti.order}`,
      sevaka: hit?.sevakaHi || 'श्रीमंदिर नियुक्त सेवक',
    };
  }
  return {
    timeApprox: hit?.timeEn || `Ritual #${niti.order}`,
    sevaka: hit?.sevakaEn || 'Designated Srimandir Servitors',
  };
}

export function localizeChhapanaBhoga(
  bhoga: ChhapanaBhogaItem,
  lang: Lang
): { category: string; ingredients: string; significance: string } {
  if (lang === 'or') {
    return {
      category: bhoga.categoryOr,
      ingredients: bhoga.mainIngredients,
      significance: bhoga.significanceOr,
    };
  }
  const hit = BHOGA_I18N[bhoga.id];
  if (lang === 'hi') {
    return {
      category: bhoga.categoryHi,
      ingredients: hit?.ingHi || 'शुद्ध सात्विक मंदिर सामग्री',
      significance: hit?.sigHi || 'श्रीमंदिर महाप्रसाद की पावन परंपरा।',
    };
  }
  return {
    category: bhoga.categoryEn,
    ingredients: hit?.ingEn || 'Pure sattvic temple ingredients',
    significance: hit?.sigEn || 'Sacred traditional offering of Srimandir Mahaprasad.',
  };
}

export function localizeSrimandirBesha(
  besha: SrimandirBeshaInfo,
  lang: Lang
): {
  season: string;
  occasion: string;
  darshanTime: string;
  attire: string;
  significance: string;
} {
  if (lang === 'or') {
    return {
      season: besha.seasonOr,
      occasion: besha.occasionOr,
      darshanTime: besha.darshanTimeApproxOr,
      attire: besha.attireOr,
      significance: besha.significanceOr,
    };
  }
  const hit = BESHA_I18N[besha.id];
  if (lang === 'hi') {
    return {
      season: hit?.seasonHi || 'पावन पर्व काल',
      occasion: hit?.occasionHi || besha.nameHi,
      darshanTime: hit?.darshanHi || 'श्रीमंदिर नीति अनुसार',
      attire: hit?.attireHi || 'पारंपरिक रेशमी वस्त्र एवं स्वर्ण आभूषण।',
      significance: hit?.sigHi || 'श्रीजगन्नाथ महाप्रभु का अत्यंत पावन दिव्य शृंगार।',
    };
  }
  return {
    season: hit?.seasonEn || 'Sacred Season',
    occasion: hit?.occasionEn || besha.nameEn,
    darshanTime: hit?.darshanEn || 'As per Srimandir Daily Schedule',
    attire: hit?.attireEn || 'Sacred temple silks, floral garlands & golden ornaments.',
    significance: hit?.sigEn || 'Sacred ceremonial adornment of Lord Jagannath at Puri Srimandir.',
  };
}
