# AeroBook - Guia rapido de apresentacao

## 1. O projeto

O AeroBook e uma aplicacao Django para:

- pesquisar voos;
- gerir companhias;
- criar e consultar reservas;
- fazer login;
- guardar dados no SQL Server.

Tecnologias:

- Python e Django;
- SQL Server;
- HTML, CSS e JavaScript;
- Docker para a base de dados.

## 2. Como iniciar

```powershell
cd C:\Users\00meg\Desktop\progamacao2\67resenha\voo
..\.venv\Scripts\python.exe manage.py check
..\.venv\Scripts\python.exe manage.py runserver
```

Abrir:

```text
http://127.0.0.1:8000/companhia/
```

## 3. Contas de teste

```text
Admin
Email: admin@aerobook.pt
Password: admin123
```

```text
Passageiro
Email: passageiro@aerobook.pt
Password: 123456
```

## 4. Divisao por pessoas

### Marco

Ficheiros:

```text
companhia/__init__.py
companhia/admin.py
companhia/migrations/
```

O Marco explica:

- migrations;
- ordem `0001`, `0002` e `0003`;
- painel de administracao do Django;
- pesquisa e filtros no `/admin/`.

Frase:

> As migrations representam a evolucao da estrutura dos dados. O admin.py permite gerir os models no painel do Django.

### Bruno

Ficheiros:

```text
companhia/apps.py
companhia/forms.py
companhia/models.py
companhia/services.py
companhia/tests.py
companhia/urls.py
companhia/views.py
```

O Bruno explica:

- models e relacoes;
- formularios e validacoes;
- regras de negocio;
- URLs e views;
- login, voos, reservas e permissoes.

Frase:

> A app companhia contem a logica principal. As URLs chamam as views, as views usam services e models, e os models comunicam com o SQL Server.

### Patrick

Ficheiros:

```text
voo/__init__.py
voo/asgi.py
voo/settings.py
voo/urls.py
voo/wsgi.py
manage.py
BasedeDados.sql
```

O Patrick explica:

- arranque do Django;
- configuracoes do projeto;
- ligacao ao SQL Server;
- rotas gerais;
- tabelas e relacoes SQL.

Frase:

> O settings.py liga o Django ao SQL Server. O BasedeDados.sql cria as tabelas, chaves e dados iniciais.

## 5. Ficheiros importantes

### `models.py`

Representa as tabelas:

- `Compania`;
- `Voo`;
- `Utilizador`;
- `Reserva`.

Relacoes:

```text
Compania -> varios Voos
Utilizador -> varias Reservas
Voo -> varias Reservas
```

### `forms.py`

Cria e valida formularios:

- companhia;
- voo;
- reserva.

### `services.py`

Contem regras de negocio:

- filtrar voos;
- criar reservas;
- reduzir lugares disponiveis;
- fazer check-in;
- apagar dados.

### `urls.py`

Liga URLs as views:

```text
/companhia/voos/
/companhia/companhias/
/companhia/reservas/
/companhia/api/auth/login/
```

### `views.py`

Recebe pedidos e devolve paginas ou JSON.

Views principais:

- `index`: pagina inicial;
- `VooListView`: lista voos;
- `VooDetailView`: detalhe do voo;
- `VooUpdateView`: edita voo;
- `ReservaListView`: lista reservas;
- `ReservaUpdateView`: edita reserva;
- `companias`: gere companhias;
- `api_login`: faz login;
- `api_reservas`: consulta/cria reservas.

### `admin.py`

Regista os models no painel:

```text
/admin/
```

### `settings.py`

Ligacao SQL:

```text
ENGINE: mssql
DATABASE: AeroBook
HOST: 127.0.0.1
PORT: 1433
DRIVER: ODBC Driver 17 for SQL Server
```

### `BasedeDados.sql`

Cria:

```text
companhia_compania
aerobook_voo
aerobook_utilizador
aerobook_reserva
```

Relacoes SQL:

```text
Companhia -> Voo
Utilizador -> Reserva
Voo -> Reserva
```

## 6. Ligacao entre ficheiros

```text
Browser
  -> urls.py
  -> views.py
  -> services.py
  -> models.py
  -> SQL Server
```

## 7. Demonstracao

1. Abrir a pagina inicial.
2. Pesquisar um voo.
3. Fazer login como passageiro.
4. Mostrar as reservas do passageiro.
5. Fazer logout.
6. Fazer login como admin.
7. Mostrar todas as reservas.
8. Mostrar a gestao de companhias.
9. Mostrar que apenas o admin edita/apaga.
10. Abrir o painel `/admin/`.

## 8. Perguntas rapidas

### Onde ficam os dados?

No SQL Server, na base de dados `AeroBook`.

### Como Django comunica com SQL?

Atraves dos models e do driver `mssql-django`.

### Para que servem as views?

Recebem pedidos, processam dados e devolvem HTML ou JSON.

### Para que servem os services?

Guardam regras de negocio para evitar repetir codigo nas views.

### Para que servem as migrations?

Registam alteracoes da estrutura dos models.

### Quem pode editar ou apagar?

O admin. Os utilizadores normais apenas consultam e gerem as suas reservas.

## 9. Frase final

> O AeroBook liga Django ao SQL Server para gerir voos, companhias, utilizadores e reservas com permissoes diferentes para passageiro e admin.
