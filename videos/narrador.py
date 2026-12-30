"""El narrador: la voz «Fenrir» de Gemini, que Kike eligió entre varias muestras.

Todas las frases de un vídeo van en una sola petición (el plan gratis deja 3 por minuto y así suenan seguidas) y se
cortan por las pausas. La clave la pone el proxy de la sesión (secreto de red de generativelanguage.googleapis.com con la
cabecera x-goog-api-key); fuera de ahí, GEMINI_API_KEY. Lo ya pedido se guarda en CACHE y no se vuelve a pedir."""
import os, json, base64, hashlib, re, subprocess, tempfile, time, difflib, numpy as np, soundfile as sf, librosa
MODELO = 'gemini-3.8-flash-tts'; VOZ_G = 'Fenrir'
ESTILO = 'Narrador de un vídeo viral de TikTok, español de España: hombre joven, con mucha energía y gancho, ritmo rápido, crea intriga y acaba con ganas'
CACHE = os.environ.get('GEMINI_CACHE', '/tmp/voz/gemini'); SR = 48000


def pide(texto, intento=0):
    """Audio a 48 kHz de un texto. `intento` pide otra toma del mismo texto."""
    os.makedirs(CACHE, exist_ok=True); f = f"{CACHE}/{hashlib.sha1(f'{MODELO}|{VOZ_G}|{ESTILO}|{texto}|{intento}'.encode()).hexdigest()[:16]}.wav"
    if not os.path.exists(f):
        cuerpo = {'contents': [{'role': 'user', 'parts': [{'text': texto, 'speech_metadata': {'style': ESTILO}}]}],
                  'generationConfig': {'responseModalities': ['AUDIO'], 'speechConfig': {'voiceConfig': {'voice': VOZ_G}}}}
        for _ in range(8):
            r = subprocess.run(['curl', '-sS', '-m', '300', '-H', f"x-goog-api-key: {os.environ.get('GEMINI_API_KEY', 'la-pone-el-proxy')}", '-H', 'Content-Type: application/json', '--data-binary', '@-',
                                f'https://generativelanguage.googleapis.com/v1beta/models/{MODELO}:generateContent'], input=json.dumps(cuerpo), capture_output=True, text=True)
            try: d = json.loads(r.stdout)
            except ValueError: d = {'error': {'message': r.stderr or r.stdout}}
            try: b = base64.b64decode(d['candidates'][0]['content']['parts'][0]['inlineData']['data']); break
            except (KeyError, IndexError):
                e = json.dumps(d.get('error', d), ensure_ascii=False)
                if 'PerDay' in e: raise SystemExit('CUPO DIARIO de Gemini agotado: ' + e[:600])
                m = re.search(r'retry in ([\d.]+)s', e); print('narrador, se reintenta:', e[:160], flush=True); time.sleep(float(m.group(1)) + 2 if m else 25)
        else: raise SystemExit('Gemini no ha devuelto audio')
        if b[:4] != b'RIFF':
            with tempfile.NamedTemporaryFile(suffix='.pcm') as t: t.write(b); t.flush(); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', '24000', '-ac', '1', '-i', t.name, f], check=True)
        else: open(f, 'wb').write(b)
    x, sr = sf.read(f, dtype='float32'); return librosa.resample(x, orig_sr=sr, target_sr=SR, res_type='soxr_hq')


def corta(x, textos, oye, liso):
    """Parte un audio con varias frases seguidas: en cada unión, el punto más callado entre la última palabra de una y la primera de la siguiente."""
    o = [(p, a, b) for q, a, b in oye(librosa.resample(x, orig_sr=SR, target_sr=16000)) for p in liso(q)]
    T = [(p, i) for i, t in enumerate(textos) for p in liso(t)]; s = difflib.SequenceMatcher(None, [p for p, _ in T], [p for p, _, _ in o], autojunk=False)
    R = {}
    for m in s.get_matching_blocks():
        for k in range(m.size): R[m.a + k] = m.b + k
    ini = []; fin = []
    for i in range(len(textos)):
        q = [R[k] for k, (_, j) in enumerate(T) if j == i and k in R]
        if not q:       # el oído la ha escrito de otra forma («Para aguas»): es lo que queda entre las de al lado
            a = max([R[k] for k, (_, j) in enumerate(T) if j < i and k in R], default=-1); b = min([R[k] for k, (_, j) in enumerate(T) if j > i and k in R], default=len(o)); q = list(range(a + 1, b))
        if not q: raise ValueError(f'no se oye la frase {i}: {textos[i]}')
        ini.append(o[q[0]][1]); fin.append(o[q[-1]][2])
    hop = 480; e = librosa.feature.rms(y=x, frame_length=1440, hop_length=hop)[0]; cortes = [0]
    for i in range(len(textos) - 1):
        a, b = sorted((fin[i], ini[i + 1])); a = max(0, int((a - .25) * SR / hop)); b = min(len(e), int((b + .25) * SR / hop) + 1)
        v = e[a:b]; callado = v < max(v.min() * 2, .06 * e.max()); runs = []; k = 0
        while k < len(v):
            if callado[k]:
                j = k
                while j < len(v) and callado[j]: j += 1
                runs.append((j - k, (k + j) // 2)); k = j
            else: k += 1
        cortes.append((a + (max(runs)[1] if runs else int(np.argmin(v)))) * hop)
    cortes.append(len(x)); return [x[cortes[i]:cortes[i + 1]] for i in range(len(textos))]
