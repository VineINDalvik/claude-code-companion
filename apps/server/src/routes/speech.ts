import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { writeFile } from 'fs/promises';
import * as path from 'path';
import { tmpdir } from 'os';
import { spawn } from 'child_process';

export async function speechRoutes(fastify: FastifyInstance) {
  // Transcribe audio file
  fastify.post('/speech/transcribe', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const data = await request.file();

      if (!data) {
        return reply.status(400).send({ error: 'No audio file provided' });
      }

      // Save audio to temp file
      const tempPath = path.join(tmpdir(), `audio-${Date.now()}.webm`);
      const buffer = await data.toBuffer();
      await writeFile(tempPath, buffer);

      // Use whisper.cpp or similar for transcription
      // For now, we'll use the system's speech recognition or return a placeholder
      // In production, integrate with ElevenLabs STT or OpenAI Whisper

      // Check if whisper is available
      const transcription = await transcribeWithWhisper(tempPath);

      return { text: transcription };
    } catch (err) {
      console.error('Transcription error:', err);
      return reply.status(500).send({ error: 'Transcription failed' });
    }
  });
}

async function transcribeWithWhisper(audioPath: string): Promise<string> {
  return new Promise((resolve) => {
    // Try using whisper.cpp CLI if available
    const whisper = spawn('whisper', [audioPath, '--model', 'base', '--output_format', 'txt', '--output_dir', tmpdir()], {
      timeout: 30000
    });

    let output = '';
    let error = '';

    whisper.stdout.on('data', (data) => {
      output += data.toString();
    });

    whisper.stderr.on('data', (data) => {
      error += data.toString();
    });

    whisper.on('close', (code) => {
      if (code === 0) {
        // Read the output file
        const outputPath = audioPath.replace('.webm', '.txt');
        // Clean up and return transcription
        resolve(output.trim() || 'Transcription completed. Please check the output file.');
      } else {
        // Fallback to Web Speech API hint
        resolve('[语音录制完成。请使用浏览器语音识别或手动输入文本。]');
      }
    });

    whisper.on('error', () => {
      // Whisper not available, return hint
      resolve('[语音已录制。Whisper 未安装，请使用浏览器语音识别或手动输入。]');
    });
  });
}
