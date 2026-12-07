# Portfólio — Victor

Site de portfólio em Node.js (Express) com HTML, CSS e JavaScript puros, e um painel para editar tudo sem mexer no código.

## Rodar

```
npm install
npm run dev
```

- Site: http://localhost:3000
- Painel: http://localhost:3000/admin

A senha do painel fica no arquivo `.env` (`ADMIN_PASSWORD=...`). Veja `.env.example`.
**Troque a senha inicial por uma senha forte antes de publicar o site.**

## O painel

- **Projetos:** adicionar, editar, excluir, mudar a ordem, marcar destaque (os destaques aparecem no topo da home) e enviar o print do site. Sem print, a home desenha uma miniatura com a cor e o tipo escolhidos.
- **Página inicial:** nome, profissão, título, apresentação, destaques, texto da seção Projetos, serviços, etapas e ferramentas.
- **Contato:** título, texto e canais (e-mail, WhatsApp, perfis nas plataformas).
- **Mensagens:** pedidos enviados pelo formulário do site (marcar como lida, copiar contato, excluir).

Tudo que é salvo no painel aparece na home na hora.

## Onde ficam os dados

- `content/site.json` — textos da home
- `content/projects.json` — projetos
- `content/messages.json` — mensagens recebidas (fora do git)
- `public/uploads/` — prints enviados

Faça backup da pasta `content/` e de `public/uploads/`.

## Estrutura

- `server.js` — servidor, API pública, login e API do painel
- `public/index.html`, `css/style.css`, `js/app.js` — home
- `public/admin.html`, `css/admin.css`, `js/admin.js` — painel
- `public/js/preview.js` — miniaturas e ícones, usados pelas duas páginas

## Segurança

- Login com sessão em cookie HttpOnly (8 horas). Reiniciar o servidor encerra as sessões.
- Limite de tentativas de login (8 a cada 15 min) e de mensagens (5 a cada 10 min por IP).
- Todos os dados enviados são validados e limitados no servidor.

## Publicar

Funciona em qualquer host Node com disco persistente (Render com disco, Railway com volume, Fly.io com volume, VPS). Comando: `npm start`. Defina `ADMIN_PASSWORD` nas variáveis de ambiente do host e use HTTPS.

## Assinatura `<vv/>` nos sites de clientes

Cole antes de `</body>` em cada site que você entregar:

```html
<script src="https://SEU-PORTFOLIO/assinatura.js" defer></script>
```

Um selo de vidro aparece num canto da página. Ao passar o mouse, ele mostra "feito por Victor Venuto"; ao clicar, abre o portfólio em nova aba com `?ref=site-do-cliente`, para você saber de onde veio a visita. O endereço do portfólio é o mesmo de onde o script for carregado, então não há nada para configurar.

Opções (atributos no próprio `<script>`):

| Atributo | Valores |
|---|---|
| `data-position` | `bottom-right` (padrão), `bottom-left`, `top-right`, `top-left` |
| `data-theme` | `dark` (padrão), `light` (para sites de fundo claro) |
| `data-href` | outro destino para o clique |

O selo usa Shadow DOM, então o CSS do site do cliente não o afeta nem é afetado por ele. Ele não aparece na impressão.
