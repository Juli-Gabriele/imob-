# imob-

Imob+ — plataforma web para compra e aluguel de imóveis, com áreas para cliente, proprietário, corretor e administrador.

## Estrutura

| Pasta | Conteúdo |
|---|---|
| `Backend/` | API REST em Java com Spring Boot, Spring Security (JWT), JPA e Flyway |
| `imob-frontend/` | Aplicação web em Angular |

## Como rodar

**Back-end** (porta 8080, banco H2 em arquivo no perfil de desenvolvimento):

```bash
cd Backend
./mvnw spring-boot:run
```

**Front-end** (porta 4200):

```bash
cd imob-frontend
npm install
npm start
```

Mais detalhes em `Backend/README.md` e `imob-frontend/README.md`.
