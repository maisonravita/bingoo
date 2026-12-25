# Transcription horodatée au mot près, sur la machine de montage (faster-whisper, gratuit). Sortie : JSON [{mot, debut, fin}].
import sys, json, os, subprocess, numpy as np
from faster_whisper import WhisperModel
m = WhisperModel(os.environ.get("WHISPER", "small"), device="cpu", compute_type="int8")
# son décodé par ffmpeg : le lecteur livré avec faster-whisper change d'une version à l'autre
son = np.frombuffer(subprocess.run(["ffmpeg", "-loglevel", "error", "-i", sys.argv[1], "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout, dtype=np.float32)
S, _ = m.transcribe(son, language="fr", word_timestamps=True, vad_filter=False, condition_on_previous_text=False)
print(json.dumps([{"mot": w.word.strip(), "debut": round(float(w.start), 3), "fin": round(float(w.end), 3)} for s in S for w in s.words], ensure_ascii=False))
