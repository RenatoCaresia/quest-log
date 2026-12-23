import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

// docs/features/ql-13-perfil.feature, "As fotos que os outros veem" (23/12/2026). Quem pode ver está nos testes do
// banco, em supabase/tests/database/fotos-para-os-outros.test.sql; aqui, o que a rota faz com a resposta dele.

const { rpc, download } = vi.hoisted(() => ({ rpc: vi.fn(), download: vi.fn() }));
vi.mock("@/lib/supabase/servidor", () => ({ criarClienteDoServidor: async () => ({ rpc, storage: { from: () => ({ download }) } }) }));

const CHAVE = "f0f0f0f0-0000-4000-9000-0000000000b2";
const CAMINHO = "f0f0f0f0-0000-4000-8000-0000000000b2/avatar-00000001-0000-4000-8000-000000000000.jpg";
const ETAG = '"avatar-00000001-0000-4000-8000-000000000000.jpg"';
const pedir = (chave = CHAVE, lugar = "avatar", headers = {}) =>
  GET(new Request("http://localhost/api/fotos", { headers }), { params: Promise.resolve({ chave, lugar }) });

describe("GET /api/fotos", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    rpc.mockResolvedValue({ data: CAMINHO, error: null });
    download.mockResolvedValue({ data: new Blob(["foto"]), error: null });
  });

  it("GET_QuemPodeVer_RecebeAFotoSemOIdDaConta", async () => {
    // Act
    const resposta = await pedir();
    // Assert
    expect(resposta.status).toBe(200);
    expect(rpc).toHaveBeenCalledWith("foto_do_perfil", { chave: CHAVE, parte: "avatar" });
    expect(download).toHaveBeenCalledWith(CAMINHO);
    expect(await resposta.text()).toBe("foto");
    expect(resposta.headers.get("content-type")).toBe("image/jpeg");
    // O navegador pergunta de novo a cada vez: mudar quem vê vale ao recarregar.
    expect(resposta.headers.get("cache-control")).toBe("private, no-cache");
    expect(JSON.stringify([...resposta.headers])).not.toContain("f0f0f0f0-0000-4000-8000");
  });

  it("GET_FotoQueONavegadorJaTem_NaoBaixaDeNovo", async () => {
    // Act
    const resposta = await pedir(CHAVE, "avatar", { "if-none-match": ETAG });
    // Assert
    expect(resposta.status).toBe(304);
    expect(rpc).toHaveBeenCalled();
    expect(download).not.toHaveBeenCalled();
  });

  it("GET_QuemPerdeuODireito_NaoVeMesmoComAFotoGuardada", async () => {
    // Arrange
    rpc.mockResolvedValue({ data: null, error: null });
    // Act
    const resposta = await pedir(CHAVE, "avatar", { "if-none-match": ETAG });
    // Assert
    expect(resposta.status).toBe(404);
    expect(resposta.headers.get("cache-control")).toBe("private, no-store");
    expect(download).not.toHaveBeenCalled();
  });

  it.each([
    ["uma chave que não é uma", "bruno", "avatar"],
    ["um lugar que não existe", CHAVE, "capa"],
  ])("GET_%s_NemPerguntaAoBanco", async (_caso, chave, lugar) => {
    // Act
    const resposta = await pedir(chave, lugar);
    // Assert
    expect(resposta.status).toBe(404);
    expect(rpc).not.toHaveBeenCalled();
  });

  it.each([
    ["sem entrar", "42501", 401],
    ["o banco falhou", "57014", 500],
  ])("GET_%s_NaoEntrega", async (_caso, code, esperado) => {
    // Arrange
    rpc.mockResolvedValue({ data: null, error: { code } });
    // Act
    const resposta = await pedir();
    // Assert
    expect(resposta.status).toBe(esperado);
    expect(download).not.toHaveBeenCalled();
  });

  it("GET_StorageNaoAbre_NaoEntrega", async () => {
    // Arrange
    download.mockResolvedValue({ data: null, error: { message: "Object not found" } });
    // Act
    const resposta = await pedir();
    // Assert
    expect(resposta.status).toBe(404);
  });
});
