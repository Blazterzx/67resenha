from django.contrib import admin

# Register your models here.
from .models import Compania, Reserva, Utilizador, Voo


@admin.register(Compania)
class CompaniaAdmin(admin.ModelAdmin):
    list_display = ('nome', 'nipc', 'endereco')
    search_fields = ('nome', 'nipc')
    list_filter = ('nome',)


@admin.register(Voo)
class VooAdmin(admin.ModelAdmin):
    list_display = ('origem', 'destino', 'data', 'partida', 'companhia', 'classe', 'preco', 'lugares_disponiveis')
    search_fields = ('origem', 'destino', 'companhia__nome', 'companhia__nipc')
    list_filter = ('companhia', 'classe', 'data')


@admin.register(Utilizador)
class UtilizadorAdmin(admin.ModelAdmin):
    list_display = ('id', 'nome', 'email', 'contacto')
    search_fields = ('nome', 'email', 'contacto')


@admin.register(Reserva)
class ReservaAdmin(admin.ModelAdmin):
    list_display = ('codigo', 'utilizador', 'voo', 'numero_passageiros', 'status', 'check_in', 'preco_total', 'data_reserva')
    search_fields = ('codigo', 'utilizador__nome', 'utilizador__email', 'voo__origem', 'voo__destino')
    list_filter = ('status', 'check_in', 'data_reserva')
