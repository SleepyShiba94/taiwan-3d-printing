# Substitutes and measured tests read by the Tech Lead on 2026-12-22. Quotes are checked by scripts/verify-quotes.mjs before merging.
import yaml
A='2026-12-22'
CK='https://www.cnckitchen.com/blog/'
G=('https://blog.prusa3d.com/the-great-guide-to-gluing-and-assembling-3d-prints_44908/','The great guide to gluing and assembling 3D prints','Prusa Research')
NUT=(CK+'helicoils-threaded-insets-and-embedded-nuts-in-3d-prints-strength-amp-strength-assessment','Helicoils vs Threaded Inserts vs Embedded Nuts','CNC Kitchen')
CHEAP=(CK+'threaded-inserts-for-3d-prints-cheap-vs-expensive','Threaded Inserts: Cheap vs Expensive','CNC Kitchen')
def o(name,fit,limits,src,where=None):
    d=dict(name=name,fit=fit,limits=limits)
    if where: d['where']=where
    d['sources']=[dict(url=u[0],title=u[1],publisher=u[2],accessed=A,quote=q) for u,q in src]; return d
S=[
dict(id='heat-set-insert',item='熱熔螺母（銅嵌件）',group='fastener',options=[
 o('一般六角螺帽，嵌進預留的槽','不必用烙鐵，螺帽最便宜；槽開在底面時最不容易拉脫。','要先在模型留好槽位，組裝時螺帽容易掉出來。鎖太緊會先壓壞塑膠。',[(NUT,'Nuts are a cheap and viable alternative if your design gives you access')],'五金行、螺絲專賣店'),
 o('螺絲直接鎖進略小的孔','只裝一兩次的零件。PETG 測試中，抗拉脫和熱熔螺母差不多。','能承受的鎖緊扭力只有熱熔螺母的三分之一左右，常拆的地方不適合。',[(NUT,'direct screwing 118 kg, the insert 119 kg, the Helicoil 120 kg, effectively identical')]),
 o('便宜的射出成型用銅螺母','受力不大的外殼與小盒子。','抗拉脫約 39 kg，品牌款約 181 kg；也比較難壓正。',[(CHEAP,"The cheap ones remain a usable alternative if your loads aren't high")],'拍賣網站、電子材料行')]),
dict(id='printing-glue',item='模型專用膠',group='adhesive',options=[
 o('一般瞬間膠（CA）','PLA、PETG、ABS 都能黏，小零件最方便。','不耐扭也不耐剝離，接縫旁可能泛白。避免用在會受熱或低溫的地方。',[(G,'CA is almost equally suitable for all common 3D printed materials')],'超商、文具店、五金行'),
 o('AB 膠（環氧樹脂）','接面不平、要填縫，或需要慢慢對位時。','要等比例混合，放太久的膠可能永遠不會硬。',[(G,'They can be used as coatings or putty')],'五金行、文具店'),
 o('PU 建築接著劑','大面積黏合 PETG。一項多種膠水的拉力測試中，它的成績最好。','要放好幾天才會全乾，不適合細小零件。',[(('https://hackaday.com/2025/01/30/comparing-adhesives-for-gluing-petg-prints','Comparing Adhesives For Gluing PETG Prints','Hackaday'),'Some superglues seem to weaken PETG, and a construction polyurethane glue is the absolute winner')],'五金行、建材行')]),
dict(id='ca-debonder',item='瞬間膠除膠劑',group='adhesive',options=[
 o('去光水或丙酮','拆開黏錯的零件。','可能連塑膠一起溶掉，先在看不到的地方試。要通風並遠離火源，不要用在 PEI 鋼板。',[(G,'you can use some nail polish removers or even pure acetone')],'美妝店、五金行')]),
dict(id='model-putty',item='模型補土',group='finishing',options=[
 o('汽車用補土','大型作品填接縫。薄薄一層，乾了用 100 號砂紙磨，再重複。','味道重，要通風並戴口罩。細小細節容易被填平。',[(('https://blog.prusa3d.com/postprocessing-of-3d-prints-step-by-step_29270/','Postprocessing of 3D prints step by step','Prusa Research'),'I recommend using body filler used in the automotive industry')],'汽車百貨、五金行'),
 o('瞬間膠當補土','填小洞與細縫，乾得快，能磨得很光滑。','比旁邊的塑膠硬，磨太多會讓周圍凹下去。',[(G,'it is often used as a surface coating or excellent makeshift putty')],'超商、文具店')]),
dict(id='bed-cleaner',item='異丙醇（IPA）清潔鋼板',group='bed',options=[
 o('洗碗精加溫水','紋理 PEI 板特別適合，能把紋路裡的油洗掉。','選沒有護手成分的洗碗精，沖乾淨並擦乾。不要用丙酮。',[(('https://wiki.bambulab.com/en/filament-acc/acc/pei-plate-clean-guide','PEI plate clean guide','Bambu Lab'),'Alcohol might just spread the oils on the print surface instead of removing it')],'家裡就有')]),
dict(id='support-filament',item='支撐專用線材',group='filament',options=[
 o('PLA 與 PETG 互當支撐介面','兩者黏不牢，支撐容易整片拆下來，底面較漂亮。','需要多色或雙噴頭機型。只在接觸面用另一種材料，可以少換料、省時間。',[(('https://wiki.bambulab.com/en/filament-acc/filament/h2d-pla-and-petg-mutual-support','Using PLA Basic and PETG as mutual supports','Bambu Lab'),"PLA and PETG don't bond well to each other")])]),
dict(id='pla-plus',item='PLA+ 強化線材',group='filament',options=[
 o('PETG','需要耐摔又稍微耐熱的零件。','比 PLA 容易牽絲，要重新調溫度與回抽。',[((CK+'the-difference-of-pla-and-pla-tested-feat-polymaker','The difference of PLA and PLA+','CNC Kitchen'),"it's worth asking whether PETG isn't the cheaper answer")])]),
dict(id='filament-dryer',item='線材烘乾機',group='storage',options=[
 o('食物乾燥機','能放進整捲線材的機型。測試中比真空乾燥快，也更有效。','先確認最低與最高溫度，溫度過高會讓線材變形。用過線材後不要再烘食物。',[((CK+'filament-drying-methods-dehydrator-vacuum-oven-desiccant','Filament Drying: Vacuum vs Oven vs Dehydrator','CNC Kitchen'),'The food dehydrator was both quicker and more effective')],'家電行、二手市集')]),
dict(id='ams-desiccant',item='AMS 原廠乾燥劑',group='storage',options=[
 o('變色矽膠，變色後烘乾再用','看顏色就知道何時該處理。','不要用氯化鈣除濕劑（常見的集水式除濕盒），吸飽會出水，可能弄壞電路。',[(('https://wiki.bambulab.com/en/knowledge-sharing/desiccant-status','AMS Desiccant Status','Bambu Lab'),'the desiccant should be replaced or reactivated by drying before reuse'),(('https://wiki.bambulab.com/en/ams/manual/humidity-detection-function','AMS humidity detection function','Bambu Lab'),'Avoid calcium chloride desiccants')],'居家用品、攝影器材行')]),
dict(id='printer-grease',item='原廠潤滑脂',group='motion',options=[
 o('鋰基白油脂','ELEGOO Centauri Carbon 2 的光軸與螺桿，官方手冊就是用這種。','其他機型先查自己的手冊；不同油脂不要混用。',[(('https://wiki.elegoo.com/centauri-carbon-2-combo/printer-maintenance-guide','Printer maintenance guide','ELEGOO'),'Apply lithium-based white grease to the Z axis optical shaft and lead screw')],'五金行、汽車百貨')]),
dict(id='brass-nozzle',item='原廠黃銅噴頭',group='hotend',options=[
 o('相容的平價黃銅噴頭','印一般 PLA、PETG，當消耗品更換。','先確認螺牙與長度相同。選出口邊緣銳利、沒有倒角的，否則較容易牽絲。',[((CK+'how-much-abrasive-filaments-damage-your-nozzle','How much abrasive filaments damage your nozzle','CNC Kitchen'),"if you buy cheap nozzles, make sure they aren't chamfered")],'3D 列印材料行、拍賣網站')]),
]
I='https://itkacher.com/pages/pla-filament-strength-test'
def r(id,brand,product,material,url,title,plat,label,posted,author,sent,asp,cond,summ,quote):
    d=dict(id=id,brand_id=brand,product=product,material=material,url=url,title=title,platform=plat,source_type='independent-test',source_label=label)
    if posted: d['posted']=posted
    d.update(author_type=author,sentiment=sent,aspects=asp,conditions=cond,summary=summ,quote=quote,accessed=A); return d
def b(id,brand,product,material,sent,asp,summ,quote): return r(id,brand,product,material,I,'PLA Filament Strength Test: 5 Brands, 6 Spools','itkacher','itkacher 五品牌盲測','2026-05-21','individual',sent,asp,'Prusa MK4；同設定；強度各 3 件，尺寸 1 件；拆封未烘乾',summ,quote)
R=[
b('itkacher-polymaker-pla','polymaker','PLA','PLA','positive',['strength'],'層間附著是六款中最高，平均 12.8 kg，綜合物理表現第一；順著線的拉力有一次明顯偏低。','Dominated this test at 12.8 kg and won overall physical performance'),
b('itkacher-esun-pla','esun','PLA','PLA','mixed',['strength','diameter'],'螺絲抗拉脫中上，但層間附著六款最低，平均 4.87 kg；圓孔縮得稍多，要留大一點。','eSUN was weakest at 4.87 kg.'),
b('itkacher-bambu-basic','bambu-lab','PLA Basic','PLA','mixed',['strength','consistency'],'成品尺寸最準，寬度只小 0.02 mm；順著線的拉力則是六款最低。','Bambu Basic was the most accurate filament'),
b('itkacher-bambu-toughplus','bambu-lab','PLA Tough+','PLA+','mixed',['strength','consistency'],'唯一裂開但沒有碎掉的一款，適合怕摔的零件；尺寸誤差最大，螺絲也較容易拉脫。','Every filament fractured explosively — except Bambu Tough+'),
b('itkacher-prusament-pla','prusament','PLA','PLA','mixed',['strength','value'],'拉力與螺絲抗拉脫最好，層間附著只排第四；把價格算進去後排最後。','Prusament won two out of five tests and finished last when price was factored in'),
r('itkacher-polymaker-copa','polymaker','CoPA 尼龍','PA','https://itkacher.com/pages/nylon-filament-moisture-test-does-drying-fully-restore-strength','Nylon Filament Moisture Test','itkacher','itkacher 尼龍受潮測試',None,'individual','mixed',['moisture','strength'],'四種含水狀態，共 8 件實際零件','剛拆封未烘乾的強度比烘乾後低約兩成，每件差異也大；重新烘乾後就恢復。用前先烘。','Even factory-sealed bags can admit trace moisture over time'),
r('cnckitchen-polymaker-polymax','polymaker','PolyMax PLA','PLA+',CK+'the-difference-of-pla-and-pla-tested-feat-polymaker','The difference of PLA and PLA+','CNC Kitchen','CNC Kitchen 材料測試',None,'unknown','mixed',['strength','heat','value'],'先烘乾；與同廠 PolyLite 比較；標題寫 feat. Polymaker，未說明線材來源','斷裂前會先明顯變形，比一般 PLA 耐撞；耐熱沒有比較好，都在 65°C 失效，價格卻高出許多。','both bars failed at 65 °C at the same moment'),
r('cnckitchen-prusament-asa','prusament','ASA','ASA',CK+'comparing-pla-petg-amp-asa-feat-prusament','Comparing PLA, PETG and ASA feat. Prusament','CNC Kitchen','CNC Kitchen 材料測試',None,'unknown','mixed',['print-quality','strength'],'MK3S 原廠設定、無外罩；標題寫 feat. Prusament，未說明線材來源','沒有外罩也印得漂亮，但層與層之間比同品牌的 PLA、PETG 弱不少。','all of the Prusament filaments printed really nicely, even ASA without any enclosure'),
]
for n,d in(('R3_substitutes',S),('R3_reviews',R)): open(f'research/v2/{n}.yaml','w',encoding='utf8',newline='\n').write(yaml.safe_dump(d,allow_unicode=True,sort_keys=False,width=2000))
print(len(S),sum(len(s['options']) for s in S),len(R))
