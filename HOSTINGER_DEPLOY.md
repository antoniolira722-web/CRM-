# Guia de Implantação na Hostinger — FERA CRM

Este projeto está pronto para rodar em **qualquer plano da Hostinger**:
1. **Hospedagem Web Compartilhada (`public_html`)** — Recomendado junto com o **Supabase** para sincronizar dados entre computadores.
2. **Hostinger Node.js Web App (Business / Cloud)** — Deploy automático via GitHub com backend Express + frontend React.
3. **Hostinger VPS (Ubuntu + PM2 + Nginx)** — Controle total com armazenamento em disco (`data/crm_store.json`) e/ou Supabase.

---

## Opção 1 — Hospedagem Compartilhada (`public_html`) + Supabase

Ideal para planos **Single, Premium ou Business** (sem precisar configurar Node.js no servidor).

1. **Configure o `.env` localmente** (opcional, ou configure o Supabase direto dentro do CRM após subir):
   ```env
   VITE_SUPABASE_URL=https://seu-projeto.supabase.co
   VITE_SUPABASE_ANON_KEY=sua-chave-anon-publica
   ```
2. **Gere o build de produção** na sua máquina:
   ```bash
   npm install
   npm run build:static
   ```
3. **Suba o conteúdo da pasta `dist/` para a Hostinger**:
   - No **hPanel**, vá em **Sites → Gerenciar → Arquivos → Gerenciador de Arquivos**.
   - Abra a pasta **`public_html`** (limpe arquivos padrão como `default.php`).
   - Envie **todo o conteúdo de dentro da pasta `dist/`** (incluindo `index.html`, a pasta `assets/` e o arquivo oculto `.htaccess`).
   - Certifique-se de que o arquivo `.htaccess` foi enviado (ative "Mostrar arquivos ocultos" no gerenciador de arquivos).
4. **Conecte o Supabase** (se ainda não colocou no `.env`):
   - Acesse seu domínio, clique no botão **Supabase** no CRM, informe a URL e a Anon Key do projeto e execute o script `supabase/schema.sql` no SQL Editor do Supabase.

> A consulta de CNPJ e todos os módulos do CRM funcionam normalmente nesse modo estático.

---

## Opção 2 — Hostinger Node.js Web App (Deploy via GitHub — Recomendado)

Ideal para planos Hostinger com suporte a **Aplicativo Web Node.js** (como Unlimited / Business / Cloud).

1. **Envie este projeto atualizado para o seu repositório no GitHub**.
2. No **hPanel da Hostinger**, deixe as **Configurações de compilação e saída** exatamente assim:
   - **Configuração predefinida:** `Expresso` (Express)
   - **Versão do node:** `22.x`
   - **Tempo de execução:** `Node.js`
   - **Diretório raiz:** `./`
   - **Gerenciador de pacotes:** `npm`
   - **Arquivo de entrada:** `server.js`
   - **Comando de compilação (Build):** `npm run build` *(se o campo aparecer no painel)*
3. **Variáveis de ambiente (opcional, mas recomendado para persistência em nuvem):**
   - `NODE_ENV` = `production`
   - `VITE_SUPABASE_URL` = URL do seu projeto Supabase
   - `VITE_SUPABASE_ANON_KEY` = Anon Key do seu projeto Supabase
4. Clique em **Implantar (Deploy)**. O arquivo `server.js` na raiz inicia automaticamente o servidor compilado na porta fornecida pela Hostinger (`process.env.PORT`).

> **Importante:** Como cada novo deploy no Node.js Web App pode reiniciar os arquivos locais do container, conecte o **Supabase** (no botão Supabase dentro do CRM ou via variáveis de ambiente) para garantir que seus leads, clientes e propostas nunca sejam perdidos entre atualizações.

---

## Opção 3 — Hostinger VPS (Ubuntu / KVM)

```bash
# 1. No servidor VPS, instale Node.js 20+ e PM2
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
sudo npm install -g pm2

# 2. Clone o projeto e faça o build
git clone SEU_REPOSITORIO.git fera-crm
cd fera-crm
npm install
npm run build

# 3. Inicie com PM2 na porta 3000
NODE_ENV=production PORT=3000 pm2 start dist/server.cjs --name fera-crm
pm2 save
pm2 startup
```

Depois aponte o **Nginx** (ou proxy do CyberPanel/CloudPanel) do seu domínio para `http://127.0.0.1:3000` com SSL (Let's Encrypt).
