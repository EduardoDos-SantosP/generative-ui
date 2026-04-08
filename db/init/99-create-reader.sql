-- Cria o role somente-leitura usado pelo agente.
-- Roda automaticamente na primeira inicialização do container (alphabetical, depois de qualquer SQL de carga de dataset).

CREATE ROLE genui_reader WITH LOGIN PASSWORD 'genui_reader_pw';

GRANT CONNECT ON DATABASE pagila TO genui_reader;
GRANT USAGE ON SCHEMA public TO genui_reader;

-- Para tabelas que já existem (caso o Pagila tenha sido carregado antes deste script).
GRANT SELECT ON ALL TABLES IN SCHEMA public TO genui_reader;
GRANT SELECT ON ALL SEQUENCES IN SCHEMA public TO genui_reader;

-- Para tabelas criadas DEPOIS (ex: usuário roda load-pagila.sh após o init).
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO genui_reader;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON SEQUENCES TO genui_reader;

-- Camada extra de defesa: timeout no nível do role (a app também aplica via SET LOCAL).
ALTER ROLE genui_reader SET statement_timeout = '10s';
