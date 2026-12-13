# Gera a fala de um indicado com as vozes neurais da Microsoft (edge-tts, o mesmo do Audiobook Generator).
# Entrada (stdin, JSON): {"parts": ["Melhor Filme Internacional.", "Les Misérables."], "voice": "...", "rate": "+0%"}
# Cada parte é gerada separadamente: a voz multilíngue reconhece o idioma de cada uma, então um título em
# francês ou inglês sai com a pronúncia certa, sem sotaque de português. Saída (stdout): o MP3 inteiro.
import asyncio, json, sys
import edge_tts

async def main():
    req = json.loads(sys.stdin.buffer.read().decode('utf-8'))
    voice = req.get('voice') or 'pt-BR-ThalitaMultilingualNeural'
    rate = req.get('rate') or '+0%'
    out = bytearray()
    for part in [p.strip() for p in req.get('parts', []) if p and p.strip()]:
        async for ch in edge_tts.Communicate(part, voice, rate=rate).stream():
            if ch['type'] == 'audio':
                out += ch['data']
    if not out:
        raise SystemExit('sem áudio')
    sys.stdout.buffer.write(bytes(out))

asyncio.run(main())
