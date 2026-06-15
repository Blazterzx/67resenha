from django.db import models

# Os models fazem a ligacao entre o codigo Python e as tabelas da base de dados.
# Cada classe representa uma entidade que o Django consegue consultar com o ORM.
class Compania(models.Model):
    nome = models.CharField(max_length=100)
    nipc = models.CharField(max_length=20, unique=True, primary_key=True)
    endereco = models.CharField(max_length=200)

    def __str__(self):
        return self.nome


class Voo(models.Model):
    id = models.BigAutoField(primary_key=True)
    origem = models.CharField(max_length=100)
    destino = models.CharField(max_length=100)
    data = models.DateField(db_column='data_voo')
    partida = models.TimeField(db_column='hora_partida')
    chegada = models.TimeField(db_column='hora_chegada')
    companhia = models.ForeignKey(
        Compania,
        # PROTECT impede apagar uma companhia se ainda existirem voos ligados a ela.
        on_delete=models.PROTECT,
        db_column='companhia_nipc',
        # related_name permite aceder aos voos de uma companhia com companhia.voos.all().
        related_name='voos',
    )
    classe = models.CharField(max_length=30)
    lugares = models.IntegerField()
    lugares_disponiveis = models.IntegerField(db_column='lugares_disponiveis')
    preco = models.DecimalField(max_digits=10, decimal_places=2)
    tripulacao = models.CharField(max_length=120, blank=True)
    escalas = models.CharField(max_length=120, default='Direto')
    criado_em = models.DateTimeField(db_column='criado_em', auto_now_add=True)

    class Meta:
        # managed=False indica que a tabela ja existe na BD e nao deve ser criada/alterada pelas migrations.
        managed = False
        # Nome real da tabela usada no SQL Server.
        db_table = 'aerobook_voo'

    def __str__(self):
        return f'{self.origem} - {self.destino}'


class Utilizador(models.Model):
    id = models.BigAutoField(primary_key=True)
    nome = models.CharField(max_length=120)
    email = models.EmailField(unique=True)
    password = models.CharField(max_length=128)
    contacto = models.CharField(max_length=30, blank=True)

    class Meta:
        # Esta tabela tambem e gerida fora das migrations do Django.
        managed = False
        db_table = 'aerobook_utilizador'

    def __str__(self):
        return self.nome


class Reserva(models.Model):
    id = models.BigAutoField(primary_key=True)
    codigo = models.CharField(max_length=30, unique=True)
    utilizador = models.ForeignKey(
        Utilizador,
        # Se o utilizador for apagado, as reservas dele tambem sao apagadas.
        on_delete=models.CASCADE,
        db_column='utilizador_id',
        related_name='reservas',
    )
    voo = models.ForeignKey(
        Voo,
        # Impede apagar um voo que ainda tenha reservas associadas.
        on_delete=models.PROTECT,
        db_column='voo_id',
        related_name='reservas',
    )
    numero_passageiros = models.IntegerField()
    data_reserva = models.DateTimeField(db_column='data_reserva', auto_now_add=True)
    status = models.CharField(max_length=30, default='confirmada')
    check_in = models.BooleanField(db_column='check_in', default=False)
    preco_total = models.DecimalField(max_digits=10, decimal_places=2)

    class Meta:
        # A tabela de reservas ja existe na base de dados.
        managed = False
        db_table = 'aerobook_reserva'

    def __str__(self):
        return self.codigo
