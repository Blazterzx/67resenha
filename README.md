# AeroBook - Guia de apresentacao

Este projeto e uma aplicacao web feita em Django para gerir voos, companhias, utilizadores e reservas. A base de dados usada e SQL Server, ligada ao Django atraves do `mssql-django`.

## 1. Ideia principal do projeto

O AeroBook simula uma plataforma de reservas de voos.

Na apresentacao, podes explicar assim:

> O objetivo do projeto e permitir consultar voos, pesquisar por origem/destino/data/classe, criar reservas, consultar historico de reservas e gerir dados persistentes numa base de dados SQL Server.

## 2. Tecnologias usadas

- Python
- Django
- SQL Server
- Docker para correr o servidor da base de dados
- HTML, CSS e JavaScript
- Cookies apenas para guardar a password se o utilizador aceitar
- `sessionStorage` para guardar a sessao temporaria do utilizador no browser

## 3. Como arrancar o projeto

Abre o terminal na pasta principal:

```powershell
cd C:\Users\00meg\Desktop\progamacao2\67resenha\voo
```

Confirma se o Django esta bem:

```powershell
..\.venv\Scripts\python.exe manage.py check
```

Aplica migrations, se for preciso:

```powershell
..\.venv\Scripts\python.exe manage.py migrate --fake-initial
```

Arranca o servidor:

```powershell
..\.venv\Scripts\python.exe manage.py runserver
```

Depois abre:

```text
http://127.0.0.1:8000/companhia/
```

## 4. Base de dados

A base de dados chama-se:

```text
AeroBook
```

O ficheiro SQL principal esta em:

```text
voo/BasedeDados.sql
```

Esse ficheiro cria as tabelas principais:

- `companhia_compania`
- `aerobook_voo`
- `aerobook_utilizador`
- `aerobook_reserva`

No `settings.py`, a ligacao esta configurada para SQL Server:

```text
HOST: 127.0.0.1
PORT: 1433
DATABASE: AeroBook
USER: sa
```

## 5. Contas de teste

Podes usar estas contas na demonstracao:

```text
Admin:
Email: admin@aerobook.pt
Password: admin123
```

```text
Passageiro:
Email: passageiro@aerobook.pt
Password: 123456
```

```text
Demo:
Email: demo@aerobook.pt
Password: 123456
```

Nota: o admin ve todas as reservas. O passageiro ve as reservas associadas ao seu email.

## 6. Funcionalidades para demonstrar

### Pagina inicial

Mostra o nome da aplicacao, menu de navegacao e pesquisa de voos.

Explicacao:

> A pagina inicial permite ao utilizador procurar voos rapidamente por origem, destino e data.

### Login

Mostra o botao `Entrar`, faz login e demonstra que:

- o botao `Entrar` desaparece;
- aparece o nome do utilizador;
- aparece o botao `Logout`;
- a sessao fica guardada no `sessionStorage`;
- a password so e guardada em cookie se o utilizador marcar essa opcao.

Explicacao:

> A sessao do utilizador nao fica guardada em cookies. Os cookies sao usados apenas para guardar a password no browser, e so se o utilizador aceitar.

### Voos

Na pagina `Voos`, mostra:

- listagem de voos;
- filtros por origem, destino, data e classe;
- detalhe de um voo;
- criacao, edicao e remocao de voos.

Explicacao:

> Os voos vem da base de dados SQL Server atraves dos models do Django. A tabela real e `aerobook_voo`.

### Companhias

Mostra o painel de companhias/voos publicados.

Explicacao:

> Cada voo esta associado a uma companhia. No model `Voo`, essa associacao e feita por uma foreign key para `Compania`.

### Reservas

Mostra a pagina de reservas com uma conta de passageiro ou admin.

Explicacao:

> Uma reserva liga um utilizador a um voo. Quando uma reserva e criada, fica guardada na tabela `aerobook_reserva`.

Com a conta admin:

> O admin consegue ver todas as reservas existentes.

Com a conta passageiro:

> O passageiro ve apenas as reservas associadas ao seu email.

## 7. Como explicar o codigo

### Models

Ficheiro:

```text
voo/companhia/models.py
```

Explicacao:

> Os models representam as tabelas da base de dados. Por exemplo, `Voo` representa a tabela `aerobook_voo`, `Reserva` representa a tabela `aerobook_reserva` e `Utilizador` representa a tabela `aerobook_utilizador`.

### Views

Ficheiro:

```text
voo/companhia/views.py
```

Explicacao:

> As views recebem pedidos do browser, consultam a base de dados e devolvem paginas HTML ou respostas JSON para o JavaScript.

### URLs

Ficheiro:

```text
voo/companhia/urls.py
```

Explicacao:

> O ficheiro de URLs liga cada endereco da aplicacao a uma view. Por exemplo, `/companhia/voos/` abre a lista de voos e `/companhia/api/reservas/` e usado pelo JavaScript para consultar reservas.

### JavaScript

Ficheiro:

```text
voo/companhia/static/companhia/script.js
```

Explicacao:

> O JavaScript trata do login, logout, pesquisa de voos, criacao de reservas e atualizacao da interface sem obrigar o utilizador a escrever tudo manualmente.

## 8. Fluxo sugerido para a apresentacao

1. Abrir a pagina inicial.
2. Explicar o objetivo do AeroBook.
3. Mostrar a pesquisa de voos.
4. Fazer login com `passageiro@aerobook.pt`.
5. Mostrar que o botao `Entrar` muda para `Logout`.
6. Abrir `Reservas` e mostrar as reservas do passageiro.
7. Fazer logout.
8. Fazer login com `admin@aerobook.pt`.
9. Abrir `Reservas` e mostrar que o admin ve todas as reservas.
10. Abrir a pagina `Voos` e mostrar filtros/detalhes.
11. Explicar rapidamente a base de dados SQL Server.
12. Mostrar `models.py` para provar a ligacao entre Django e SQL.

## 9. Perguntas provaveis e respostas

### Onde os dados ficam guardados?

Ficam guardados no SQL Server, na base de dados `AeroBook`.

### O Django cria todas as tabelas automaticamente?

Nem todas. Algumas tabelas foram criadas pelo ficheiro SQL e os models usam `managed = False`, porque a estrutura ja existe na base de dados.

### Porque usaste cookies?

So para guardar a password se o utilizador aceitar. A sessao do login fica no `sessionStorage`, nao em cookie.

### O que acontece ao fazer logout?

O `sessionStorage` e limpo e a interface volta a mostrar o botao `Entrar`.

### Como uma reserva se liga a um utilizador?

A tabela `aerobook_reserva` tem o campo `utilizador_id`, que aponta para a tabela `aerobook_utilizador`.

### Como uma reserva se liga a um voo?

A tabela `aerobook_reserva` tem o campo `voo_id`, que aponta para a tabela `aerobook_voo`.

## 10. Frase final para terminar a apresentacao

> Com este projeto consegui ligar uma interface web em Django a uma base de dados SQL Server, permitindo gerir voos e reservas com dados persistentes e uma experiencia simples para passageiro e admin.