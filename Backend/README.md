# Imob+ — API (backend)

API REST da plataforma Imob+ em **Spring Boot 4 / Java 25**, consumida pelo frontend **Angular**.
Especificação: `Imob+ — Documentação Técnica e Funcional v2.0`. Decisões que o documento não fechava: [docs/decisoes.md](docs/decisoes.md).

## Rodar em desenvolvimento

Não precisa instalar banco: o perfil `dev` (padrão) usa H2 em arquivo (`./data/imob-dev`).

```bash
./mvnw spring-boot:run
```

- API: http://localhost:8080/api/v1
- Swagger UI: http://localhost:8080/swagger-ui.html
- Console H2: http://localhost:8080/h2-console (JDBC URL `jdbc:h2:file:./data/imob-dev`, usuário `sa`, sem senha)
- Admin inicial de dev: `admin@imob.local` / `Admin12345` (só no perfil dev; em produção use `ADMIN_EMAIL` e `ADMIN_INITIAL_PASSWORD`)
- E-mails (cadastro, convite de lead, recuperação de senha) aparecem no log enquanto não houver SMTP. Com o Mailpit do `docker-compose.yml`, defina `MAIL_HOST=localhost` e veja em http://localhost:8025.

No IntelliJ: abra a pasta, espere o Maven importar e rode `ImobApplication`. Use o JDK 25 em *Project Structure → SDK*.

## Rodar com MySQL (perfil prod)

```bash
docker compose up -d
```

Variáveis de ambiente:

| Variável | Uso |
|---|---|
| `SPRING_PROFILES_ACTIVE=prod` | Liga o MySQL |
| `DB_URL`, `DB_USER`, `DB_PASSWORD` | Ex.: `jdbc:mysql://localhost:3306/imob?useUnicode=true&characterEncoding=utf8`, `imob`, `imob` |
| `JWT_SECRET` | Chave HS256 em Base64, mínimo 32 bytes |
| `JWT_ACCESS_MINUTES`, `JWT_REFRESH_DAYS` | Validades (padrão 15 e 7) |
| `CORS_ALLOWED_ORIGINS` | Origem do Angular (padrão `http://localhost:4200`) |
| `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASSWORD`, `MAIL_FROM` | SMTP |
| `FRONTEND_URL` | Base dos links de ativação e redefinição de senha |
| `STORAGE_PATH` | Pasta das imagens (padrão `./data/uploads`) |
| `ADMIN_EMAIL`, `ADMIN_INITIAL_PASSWORD` | Admin inicial, criado só se não existir admin |

## Testes

```bash
./mvnw test
```

Unidade (compatibilidade — o exemplo da seção 6.4 dá 70 —, máquinas de estado, CPF/CNPJ) e integração
(fluxo completo do cadastro à conclusão da negociação, rotação do refresh token, bloqueio após 5 falhas,
limite de requisições), contra H2 em modo MySQL.

## Integração com o Angular

- **Access token**: vem no corpo de `POST /auth/login` e `/auth/refresh` (`accessToken`, validade 15 min). Guarde em memória (serviço), não em `localStorage`, e envie em `Authorization: Bearer ...`.
- **Refresh token**: cookie `imob_refresh` HttpOnly, SameSite=Strict, path `/api/v1/auth`. As chamadas de auth precisam de `withCredentials: true`.
- **Renovação**: um `HttpInterceptor` chama `POST /auth/refresh` ao receber 401 e repete a requisição.
- **Erros**: `ProblemDetail` com `code` estável (ex.: `HORARIO_INDISPONIVEL`, `PROPOSTA_EM_ANDAMENTO`) e `errors[]` nos de validação.
- **Paginação**: `page`, `size` (máx. 100), `sort=campo,asc|desc`; resposta `{content, page, size, totalElements, totalPages}`.
- **Datas**: ISO-8601 com fuso (`2026-10-12T14:00:00-03:00`).
- **Tipos TypeScript**: gere a partir de `http://localhost:8080/v3/api-docs` com `openapi-generator`.

## Estrutura

Um pacote por módulo de negócio e, dentro de cada um, as mesmas camadas:

```
io.github.imob.<modulo>
├── controller/   endpoints REST (sem regra de negócio)
├── service/      regras, transações, checagem de posse, máquinas de estado
├── repository/   Spring Data JPA (e Specifications)
├── model/        entidades JPA e enums
├── dto/          requests e responses (records)
├── mapper/       entidade → DTO (quando existe)
└── event/        eventos de domínio trocados com outros módulos (quando existe)
```

| Módulo | Conteúdo |
|---|---|
| `usuario` | Conta de login, papéis, `/users/me`, administração de usuários, LGPD, admin inicial (`config/`) |
| `cliente` | Perfil de cliente |
| `proprietario` | Perfil de proprietário e verificação pelo admin |
| `corretor` | Perfil de corretor |
| `auth` | Cadastro, login, refresh, logout, recuperação de senha, ativação de lead |
| `atendimento` | Vínculo corretor × cliente, leads, fila e transferência |
| `catalogo` | Cidades, bairros, tipos, características, parâmetros |
| `imovel` | Imóveis, aprovação, disponibilidade, busca, imagens, visualizações |
| `favorito` | Favoritos |
| `compatibilidade` | Preferências, pesos, `CalculadoraCompatibilidade` |
| `mensagem` | Conversas e mensagens |
| `visita` | Visitas |
| `proposta` | Propostas, contrapropostas, expiração |
| `negociacao` | Etapas, conclusão e cancelamento |
| `notificacao` | Notificações internas (após o commit) |
| `relatorio` | Relatórios e indicadores (só leitura) |
| `shared` | Configuração, segurança (JWT, rate limit), erros, validação, armazenamento, auditoria, e-mail |

Um módulo usa os services dos outros, nunca os repositories deles (seção 10.2).
