# Transcription horodatée au mot près, sur la machine de montage (faster-whisper, gratuit). Sortie : JSON [{mot, debut, fin}].
import sys, json, os
from faster_whisper import WhisperModel
m = WhisperModel(os.environ.get("WHISPER", "small"), device="cpu", compute_type="int8")
S, _ = m.transcribe(sys.argv[1], language="fr", word_timestamps=True, vad_filter=False, condition_on_previous_text=False)
print(json.dumps([{"mot": w.word.strip(), "debut": round(float(w.start), 3), "fin": round(float(w.end), 3)} for s in S for w in s.words], ensure_ascii=False))
