import {
  Controller,
  Get,
  MiddlewareConsumer,
  Module,
  NestModule
} from "@nestjs/common";
import { FastifyAdapter, NestFastifyApplication } from "@nestjs/platform-fastify";
import { Test } from "@nestjs/testing";
import type { IncomingMessage, ServerResponse } from "node:http";

@Controller("probe")
class ProbeController {
  @Get("status")
  status() {
    return { status: "ok" };
  }
}

@Module({ controllers: [ProbeController] })
class ProbeModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply((_request: IncomingMessage, response: ServerResponse, next: () => void) => {
        response.setHeader("x-middleware-probe", "ok");
        next();
      })
      .forRoutes(ProbeController);
  }
}

describe("adapter Nest/Fastify", () => {
  it("uruchamia middleware i przekazuje żądanie do kontrolera bez bazy danych", async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ProbeModule]
    }).compile();
    const app = moduleRef.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter({ logger: false })
    );

    try {
      await app.init();
      const response = await app.inject({ method: "GET", url: "/probe/status" });
      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({ status: "ok" });
      expect(response.headers["x-middleware-probe"]).toBe("ok");
    } finally {
      await app.close();
    }
  });
});
