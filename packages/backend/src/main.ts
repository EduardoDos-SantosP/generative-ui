import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module'

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    // Adapter Express é o default — explicitamos pra documentar a escolha.
    // (Ver memory: backend_stack.md sobre por que não Fastify.)
  })

  // CORS aberto pro frontend Vue dev (Vite roda em :5173)
  app.enableCors({
    origin: ['http://localhost:5173'],
    credentials: true,
  })

  const port = Number(process.env.BACKEND_PORT ?? 3000)
  await app.listen(port)
  // eslint-disable-next-line no-console
  console.log(`[backend] running on http://localhost:${port}`)
}

bootstrap().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('[backend] bootstrap failed', err)
  process.exit(1)
})
