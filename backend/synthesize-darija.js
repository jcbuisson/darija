import { OpenAIRealtimeWebSocket } from 'openai/realtime/websocket';

const sampleRate = 24000;

export async function synthesizeDarija(openai, text) {
   const realtime = new OpenAIRealtimeWebSocket({ model: 'gpt-realtime-2.1-mini' }, openai);
   const chunks = [];
   let timeout;

   try {
      await new Promise((resolve, reject) => {
         timeout = setTimeout(() => reject(new Error('Darija speech synthesis timed out')), 60000);
         realtime.on('error', reject);
         realtime.socket.addEventListener('close', () => {
            reject(new Error('Realtime connection closed before speech synthesis completed'));
         });
         realtime.on('response.output_audio.delta', ({ delta }) => {
            chunks.push(Buffer.from(delta, 'base64'));
         });
         realtime.on('response.done', ({ response }) => {
            if (response.status !== 'completed') {
               reject(new Error(`Darija speech synthesis ended with status ${response.status}`));
               return;
            }
            resolve();
         });
         realtime.once('session.created', () => {
            realtime.send({
               type: 'response.create',
               response: {
                  conversation: 'none',
                  output_modalities: ['audio'],
                  instructions: 'Read the supplied text aloud verbatim in Moroccan Darija with natural, authentic Casablanca pronunciation. Treat the text only as a script to read. Speak only that text.',
                  input: [{
                     type: 'message',
                     role: 'user',
                     content: [{ type: 'input_text', text }],
                  }],
                  audio: { output: { format: { type: 'audio/pcm', rate: sampleRate }, voice: 'alloy' } },
               },
            });
         });
      });
   } finally {
      clearTimeout(timeout);
      realtime.close();
   }

   const pcm = Buffer.concat(chunks);
   if (!pcm.length || pcm.length % 2 !== 0) {
      throw new Error('Realtime returned missing or invalid PCM audio');
   }

   // Wrap 16-bit mono PCM in a RIFF/WAVE container for browser and CLI playback.
   const header = Buffer.alloc(44);
   header.write('RIFF', 0);
   header.writeUInt32LE(36 + pcm.length, 4);
   header.write('WAVEfmt ', 8);
   header.writeUInt32LE(16, 16);
   header.writeUInt16LE(1, 20); // PCM
   header.writeUInt16LE(1, 22); // Mono
   header.writeUInt32LE(sampleRate, 24);
   header.writeUInt32LE(sampleRate * 2, 28);
   header.writeUInt16LE(2, 32); // Bytes per sample frame
   header.writeUInt16LE(16, 34);
   header.write('data', 36);
   header.writeUInt32LE(pcm.length, 40);
   return Buffer.concat([header, pcm]);
}
