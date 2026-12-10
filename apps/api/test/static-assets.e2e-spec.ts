import fastifyStatic from "@fastify/static";
import Fastify from "fastify";
import { mkdtempSync, rmdirSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

describe("serwowanie plików statycznych", () => {
  it("udostępnia plik i pobranie z nazwą załącznika", async () => {
    const root = mkdtempSync(join(tmpdir(), "klinika-static-test-"));
    const file = join(root, "material.txt");
    const content = "Syntetyczny materiał testowy";
    const app = Fastify();
    writeFileSync(file, content);

    try {
      await app.register(fastifyStatic, { root });
      app.get("/download", (_request, reply) =>
        reply.download("material.txt", "material warsztatowy.txt")
      );

      const preview = await app.inject("/material.txt");
      expect(preview.statusCode).toBe(200);
      expect(preview.body).toBe(content);

      const download = await app.inject("/download");
      expect(download.statusCode).toBe(200);
      expect(download.body).toBe(content);
      expect(download.headers["content-disposition"]).toBe(
        'attachment; filename="material warsztatowy.txt"'
      );
    } finally {
      await app.close();
      unlinkSync(file);
      rmdirSync(root);
    }
  });
});
