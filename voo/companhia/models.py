from django.db import models

# Create your models here.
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
        on_delete=models.PROTECT,
        db_column='companhia_nipc',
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
        managed = False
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
        managed = False
        db_table = 'aerobook_utilizador'

    def __str__(self):
        return self.nome


class Reserva(models.Model):
    id = models.BigAutoField(primary_key=True)
    codigo = models.CharField(max_length=30, unique=True)
    utilizador = models.ForeignKey(
        Utilizador,
        on_delete=models.CASCADE,
        db_column='utilizador_id',
        related_name='reservas',
    )
    voo = models.ForeignKey(
        Voo,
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
        managed = False
        db_table = 'aerobook_reserva'

    def __str__(self):
        return self.codigo
