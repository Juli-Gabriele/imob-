# Decisões de implementação

Pontos que a documentação técnica (v2.0) não especificava ou que precisaram de ajuste.
Em cada um foi escolhida a opção mais simples e segura (seção 13.3).

## Projeto

| Tema | Documento | Decisão |
|---|---|---|
| Versões | Java 21, Spring Boot 3.x | Mantidos **Java 25 e Spring Boot 4.0.2**, que o projeto já usava. Jackson 3, Hibernate 7 e Spring Security 7 vêm com o Boot 4. |
| Pacote base | `br.com.imobmais` | Mantido **`io.github.imob`**, com a mesma organização por módulo (seção 10.1). |
| Camadas | `dto/` e arquivos soltos no módulo | Cada módulo tem subpacotes `controller/`, `service/`, `repository/`, `model/`, `dto/` (e `mapper/`, `event/` quando precisa). Os perfis viraram módulos próprios: `cliente`, `proprietario` e `corretor`; `usuario` fica com a conta e os papéis. |
| Verificação de proprietário | Resposta não especificada | `PATCH /admin/owners/{id}/verification` fica no módulo `proprietario` e devolve o perfil do proprietário. |
| Banco em dev | MySQL | **H2 em arquivo, modo MySQL**, no perfil `dev` (`./data/imob-dev`). MySQL no perfil `prod`. As migrations são as mesmas nos dois. |
| Testes | Testcontainers (MySQL) | **H2 em memória, modo MySQL**, porque a máquina de desenvolvimento não tem Docker garantido. Para rodar contra MySQL real, basta trocar a URL do `src/test/resources/application.yml`. |
| JWT | HS256 | Biblioteca **jjwt 0.12**. |
| Rate limit | 10/min login, 30/min mensagens | Em memória, por janela de 1 minuto (suficiente para uma instância). Propostas: 10/min por usuário. Desligável com `imob.rate-limit.enabled=false`. |

## Modelo de dados

| Tabela | Decisão |
|---|---|
| `refresh_token` | Coluna **`familia`**: cada login abre uma família; o reuso de token rotacionado revoga a família inteira (seção 4.1). |
| `visita` | Colunas **`finalidade`** (VENDA/ALUGUEL), para cancelar só as visitas da finalidade negociada (seção 4.9), e **`reagendamento_por`**, para saber quem é "a outra parte" que confirma o novo horário (seção 5.2). |
| `historico_negociacao` | Coluna **`interna`**: as observações de `POST /negotiations/{id}/notes` só aparecem para corretor e admin. |
| `imagem_imovel` | Coluna **`enviada_em`** (data de envio, citada na seção 4.3). |
| `usuario` | Coluna `nome` usada pelo admin e como nome de exibição. |
| Datas | `criado_em` e `atualizado_em` também em atendimento, imóvel, preferência, conversa, visita, proposta e negociação. |

## Regras

| Tema | Decisão |
|---|---|
| Corretor cria imóvel | O corretor que cadastra o imóvel em nome de um proprietário vira o **corretor responsável**; sem isso ele não conseguiria editar o próprio cadastro. O admin pode trocar depois. |
| Confirmar reagendamento | `PATCH /visits/{id}/confirm` aceita também o **cliente**, mas só para confirmar um novo horário proposto pelo corretor (seção 5.2, "a outra parte"). |
| Arquivo de imagem | Novo endpoint **`GET /properties/{id}/images/{imageId}/file`**, público para imóvel publicado, para o Angular exibir a galeria. |
| Indicadores do proprietário | `GET /owners/me/properties/{id}/stats` fica no módulo `relatorio`, que só lê dados de vários módulos. |
| Lead já cadastrado | `POST /brokers/me/clients` responde **409 `CLIENTE_JA_CADASTRADO`**; o vínculo acontece quando o cliente interage com um imóvel do corretor. |
| Proposta "em andamento" | ENVIADA, EM_ANALISE e SUSPENSA contam para o limite de 1 por cliente, imóvel e tipo. |
| Localização na compatibilidade | Nota 0,6 quando a cidade do imóvel está entre as cidades informadas **ou** é a cidade de um bairro informado (assim o exemplo da seção 6.4 dá 70). |
| Sem critérios informados | Com só a finalidade preenchida, todos os imóveis recebem nota 100. |
| Endereço para corretor | Todo corretor vê o endereço completo (matriz da seção 3: ✓). |
| Bloqueio por tentativas | Usa `bloqueado_ate` por 15 minutos sem mudar o status da conta; `BLOQUEADA` fica para o bloqueio pelo admin. |
| JSON | `fail-on-null-for-primitives` desligado: campos booleanos e numéricos ausentes valem `false`/0, como o Angular costuma enviar. |
