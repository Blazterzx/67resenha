-- Base de dados AeroBook / PrjctVoos
-- Dialeto: Microsoft SQL Server / T-SQL
--
-- Container detetado:
--   Imagem: p2703/ulht-db25:MSSQL.latest
--   Porta: 1433
--
-- No SQL Server Management Studio / Azure Data Studio:
--   1. Liga ao servidor localhost,1433
--   2. Executa este ficheiro

IF DB_ID(N'AeroBook') IS NULL
BEGIN
    CREATE DATABASE AeroBook;
END;
GO

USE AeroBook;
GO

IF OBJECT_ID(N'dbo.companhia_compania', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.companhia_compania (
        nipc NVARCHAR(20) NOT NULL PRIMARY KEY,
        nome NVARCHAR(100) NOT NULL,
        endereco NVARCHAR(200) NOT NULL
    );
END;
GO

IF OBJECT_ID(N'dbo.aerobook_utilizador', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.aerobook_utilizador (
        id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        nome NVARCHAR(120) NOT NULL,
        email NVARCHAR(254) NOT NULL UNIQUE,
        password NVARCHAR(128) NOT NULL,
        contacto NVARCHAR(30) NOT NULL DEFAULT N''
    );
END;
GO

IF OBJECT_ID(N'dbo.aerobook_voo', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.aerobook_voo (
        id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        origem NVARCHAR(100) NOT NULL,
        destino NVARCHAR(100) NOT NULL,
        data_voo DATE NOT NULL,
        hora_partida TIME NOT NULL,
        hora_chegada TIME NOT NULL,
        companhia_nipc NVARCHAR(20) NOT NULL,
        classe NVARCHAR(30) NOT NULL,
        lugares INT NOT NULL,
        lugares_disponiveis INT NOT NULL,
        preco DECIMAL(10, 2) NOT NULL,
        tripulacao NVARCHAR(120) NOT NULL DEFAULT N'',
        escalas NVARCHAR(120) NOT NULL DEFAULT N'Direto',
        criado_em DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
        CONSTRAINT fk_aerobook_voo_companhia
            FOREIGN KEY (companhia_nipc)
            REFERENCES dbo.companhia_compania(nipc),
        CONSTRAINT chk_aerobook_voo_lugares
            CHECK (lugares >= 0),
        CONSTRAINT chk_aerobook_voo_lugares_disponiveis
            CHECK (lugares_disponiveis >= 0 AND lugares_disponiveis <= lugares),
        CONSTRAINT chk_aerobook_voo_preco
            CHECK (preco >= 0)
    );
END;
GO

IF OBJECT_ID(N'dbo.aerobook_reserva', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.aerobook_reserva (
        id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        codigo NVARCHAR(30) NOT NULL UNIQUE,
        utilizador_id BIGINT NOT NULL,
        voo_id BIGINT NOT NULL,
        numero_passageiros INT NOT NULL,
        data_reserva DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
        status NVARCHAR(30) NOT NULL DEFAULT N'confirmada',
        check_in BIT NOT NULL DEFAULT 0,
        preco_total DECIMAL(10, 2) NOT NULL,
        CONSTRAINT fk_aerobook_reserva_utilizador
            FOREIGN KEY (utilizador_id)
            REFERENCES dbo.aerobook_utilizador(id)
            ON DELETE CASCADE,
        CONSTRAINT fk_aerobook_reserva_voo
            FOREIGN KEY (voo_id)
            REFERENCES dbo.aerobook_voo(id),
        CONSTRAINT chk_aerobook_reserva_passageiros
            CHECK (numero_passageiros > 0),
        CONSTRAINT chk_aerobook_reserva_preco_total
            CHECK (preco_total >= 0)
    );
END;
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = N'idx_aerobook_voo_origem_destino'
      AND object_id = OBJECT_ID(N'dbo.aerobook_voo')
)
BEGIN
    CREATE INDEX idx_aerobook_voo_origem_destino
        ON dbo.aerobook_voo (origem, destino);
END;
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = N'idx_aerobook_voo_data'
      AND object_id = OBJECT_ID(N'dbo.aerobook_voo')
)
BEGIN
    CREATE INDEX idx_aerobook_voo_data
        ON dbo.aerobook_voo (data_voo);
END;
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = N'idx_aerobook_voo_companhia'
      AND object_id = OBJECT_ID(N'dbo.aerobook_voo')
)
BEGIN
    CREATE INDEX idx_aerobook_voo_companhia
        ON dbo.aerobook_voo (companhia_nipc);
END;
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = N'idx_aerobook_reserva_utilizador'
      AND object_id = OBJECT_ID(N'dbo.aerobook_reserva')
)
BEGIN
    CREATE INDEX idx_aerobook_reserva_utilizador
        ON dbo.aerobook_reserva (utilizador_id);
END;
GO

IF NOT EXISTS (SELECT 1 FROM dbo.companhia_compania WHERE nipc = N'500000001')
BEGIN
    INSERT INTO dbo.companhia_compania (nipc, nome, endereco)
    VALUES (N'500000001', N'TAP Air Portugal', N'Aeroporto de Lisboa, Lisboa');
END;

IF NOT EXISTS (SELECT 1 FROM dbo.companhia_compania WHERE nipc = N'500000002')
BEGIN
    INSERT INTO dbo.companhia_compania (nipc, nome, endereco)
    VALUES (N'500000002', N'Ryanair', N'Aeroporto Francisco Sa Carneiro, Porto');
END;
GO

IF NOT EXISTS (SELECT 1 FROM dbo.aerobook_utilizador WHERE email = N'demo@aerobook.pt')
BEGIN
    INSERT INTO dbo.aerobook_utilizador (nome, email, password, contacto)
    VALUES (N'Demo', N'demo@aerobook.pt', N'123456', N'+351 912345678');
END;
GO

IF NOT EXISTS (
    SELECT 1
    FROM dbo.aerobook_voo
    WHERE origem = N'Lisboa'
      AND destino = N'Paris'
      AND data_voo = '2026-06-15'
      AND hora_partida = '10:30'
)
BEGIN
    INSERT INTO dbo.aerobook_voo (
        origem,
        destino,
        data_voo,
        hora_partida,
        hora_chegada,
        companhia_nipc,
        classe,
        lugares,
        lugares_disponiveis,
        preco,
        tripulacao,
        escalas
    )
    VALUES (
        N'Lisboa',
        N'Paris',
        '2026-06-15',
        '10:30',
        '13:00',
        N'500000001',
        N'Turistica',
        120,
        115,
        85.00,
        N'TP001',
        N'Direto'
    );
END;

IF NOT EXISTS (
    SELECT 1
    FROM dbo.aerobook_voo
    WHERE origem = N'Porto'
      AND destino = N'Londres'
      AND data_voo = '2026-07-20'
      AND hora_partida = '14:00'
)
BEGIN
    INSERT INTO dbo.aerobook_voo (
        origem,
        destino,
        data_voo,
        hora_partida,
        hora_chegada,
        companhia_nipc,
        classe,
        lugares,
        lugares_disponiveis,
        preco,
        tripulacao,
        escalas
    )
    VALUES (
        N'Porto',
        N'Londres',
        '2026-07-20',
        '14:00',
        '16:30',
        N'500000002',
        N'Turistica',
        180,
        170,
        65.00,
        N'RY001',
        N'Direto'
    );
END;
GO

DECLARE @demo_utilizador_id BIGINT;
DECLARE @voo_lisboa_paris_id BIGINT;
DECLARE @voo_porto_londres_id BIGINT;

SELECT @demo_utilizador_id = id
FROM dbo.aerobook_utilizador
WHERE email = N'demo@aerobook.pt';

SELECT TOP 1 @voo_lisboa_paris_id = id
FROM dbo.aerobook_voo
WHERE origem = N'Lisboa'
  AND destino = N'Paris'
  AND data_voo = '2026-06-15'
ORDER BY id;

SELECT TOP 1 @voo_porto_londres_id = id
FROM dbo.aerobook_voo
WHERE origem = N'Porto'
  AND destino = N'Londres'
  AND data_voo = '2026-07-20'
ORDER BY id;

IF @demo_utilizador_id IS NOT NULL
   AND @voo_lisboa_paris_id IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM dbo.aerobook_reserva WHERE codigo = N'RESDEMO0001')
BEGIN
    INSERT INTO dbo.aerobook_reserva (
        codigo,
        utilizador_id,
        voo_id,
        numero_passageiros,
        status,
        check_in,
        preco_total
    )
    VALUES (
        N'RESDEMO0001',
        @demo_utilizador_id,
        @voo_lisboa_paris_id,
        2,
        N'confirmada',
        0,
        170.00
    );
END;

IF @demo_utilizador_id IS NOT NULL
   AND @voo_porto_londres_id IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM dbo.aerobook_reserva WHERE codigo = N'RESDEMO0002')
BEGIN
    INSERT INTO dbo.aerobook_reserva (
        codigo,
        utilizador_id,
        voo_id,
        numero_passageiros,
        status,
        check_in,
        preco_total
    )
    VALUES (
        N'RESDEMO0002',
        @demo_utilizador_id,
        @voo_porto_londres_id,
        1,
        N'confirmada',
        1,
        65.00
    );
END;

GO
