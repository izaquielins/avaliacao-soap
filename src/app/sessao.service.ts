import { Injectable, signal } from '@angular/core';

/* ATENÇÃO: acesso de TESTE, não é segurança.
   O app roda todo no navegador; quem quiser consegue ler este código e pular a tela de login.
   Para restringir o acesso de verdade, use um serviço de contas (ex.: Supabase Auth) ou a
   proteção de acesso do Netlify. A senha fica guardada como hash SHA-256, não em texto. */
const HASH_SENHA = '893a69236c0d41179cd6a33ccfdcad118178d66f945fa916dd94f1e939e8216b';
const CHAVE = 'soapp.sessao';
const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

async function sha256(t: string): Promise<string> {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
}

/** Sessão de teste: dura até fechar a aba (sessionStorage); guarda só o e-mail. */
@Injectable({ providedIn: 'root' })
export class SessaoService {
  readonly email = signal<string | null>(this.ler());

  private ler(): string | null {
    try { return sessionStorage.getItem(CHAVE); } catch { return null; }
  }

  /** Devolve uma mensagem de erro, ou null quando entrou. */
  async entrar(email: string, senha: string): Promise<string | null> {
    const e = email.trim().toLowerCase();
    if (!EMAIL_OK.test(e)) return 'Informe um e-mail válido.';
    if (!senha) return 'Informe a senha.';
    if ((await sha256(senha)) !== HASH_SENHA) return 'E-mail ou senha incorretos.';
    try { sessionStorage.setItem(CHAVE, e); } catch { /* navegação privada sem armazenamento: vale só nesta tela */ }
    this.email.set(e);
    return null;
  }

  sair(): void {
    try { sessionStorage.removeItem(CHAVE); } catch { /* idem */ }
    this.email.set(null);
  }
}
