"""pronunciations only, without loading the voice"""
import sys,os,re; sys.path.insert(0,'/home/claude/v2/dl/mis/mk')
import espeakng_loader
from phonemizer.backend.espeak.wrapper import EspeakWrapper
EspeakWrapper.set_library(espeakng_loader.get_library_path())
try: EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
except Exception: os.environ['ESPEAK_DATA_PATH']=espeakng_loader.get_data_path()
from misaki import en,espeak
_g={}
def g2p(t,brit):
    if brit not in _g: _g[brit]=en.G2P(trf=False,british=brit,fallback=espeak.EspeakFallback(british=brit))
    return _g[brit](t)[0]
def last(t,brit,ph=None): return re.sub(r'[ .,!?…;:—"“”()ˈˌː]','',ph or g2p(t,brit))[-1:]
