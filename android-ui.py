import subprocess,sys,time,xml.etree.ElementTree as ET
from pathlib import Path
out=Path('captures');out.mkdir(exist_ok=True)
def cmd(*args,check=True):return subprocess.run(['adb',*args],capture_output=True,check=check)
def tree():
 cmd('shell','uiautomator','dump','/sdcard/quiet.xml',check=False)
 return ET.fromstring(cmd('shell','cat','/sdcard/quiet.xml').stdout)
def tap(words,seconds):
 import re
 until=time.time()+seconds
 while time.time()<until:
  try:
   root=tree()
   for n in root.iter('node'):
    text=n.attrib.get('text','')+' '+n.attrib.get('content-desc','')
    if any(w in text for w in words):
     xy=list(map(int,re.findall(r'\d+',n.attrib['bounds'])));cmd('shell','input','tap',str((xy[0]+xy[2])//2),str((xy[1]+xy[3])//2));time.sleep(1);return True
  except Exception: pass
  time.sleep(2)
 return False
def snap(name):
 time.sleep(1);(out/(name+'.png')).write_bytes(cmd('exec-out','screencap','-p').stdout)
 try:(out/(name+'.xml')).write_bytes(ET.tostring(tree(),encoding='utf-8'))
 except Exception:pass
cmd('shell','wm','size','1080x2340');cmd('shell','wm','density','440');cmd('reverse','tcp:8081','tcp:8081')
cmd('shell','am','start','-a','android.intent.action.VIEW','-d','exp://127.0.0.1:8081','host.exp.exponent')
for n in range(45):
 try:
  root=tree();s=ET.tostring(root,encoding='unicode')
  if 'Куда вам хочется' in s:break
  if any(k in s for k in ['Got it','Continue','Allow']):tap(['Got it','Continue','While using','Allow'],2)
 except Exception: pass
 time.sleep(3)
snap('android-start')
assert tap(['Осенью к морю','Хочу осенью к морю'],30),'start';snap('android-recommendations')
assert tap(['Открыть Пхукет','Пхукет у моря'],20),'recommendations';snap('android-detail')
assert tap(['Действия с поездкой'],20),'detail';snap('android-sheet');tap(['Готово','Закрыть'],10);tap(['Назад в диалог','Диалог'],10);tap(['Сменить тему'],10);snap('android-dark');assert tap(['Голосовой режим','Голос'],15);snap('android-voice')
