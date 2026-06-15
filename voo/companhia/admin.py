from django.contrib import admin

from .models import Compania, Reserva, Utilizador, Voo


# Regista o model no painel /admin/ e define que colunas/filtros aparecem.
@admin.register(Compania)
class CompaniaAdmin(admin.ModelAdmin):
    list_display = ('nome', 'nipc', 'endereco')
    search_fields = ('nome', 'nipc')
    list_filter = ('nome',)


@admin.register(Voo)
class VooAdmin(admin.ModelAdmin):
    # list_display escolhe as colunas da tabela no admin.
    list_display = ('origem', 'destino', 'data', 'partida', 'companhia', 'classe', 'preco', 'lugares_disponiveis')
    # search_fields permite pesquisar por campos do voo e da companhia ligada por ForeignKey.
    search_fields = ('origem', 'destino', 'companhia__nome', 'companhia__nipc')
    list_filter = ('companhia', 'classe', 'data')


@admin.register(Utilizador)
class UtilizadorAdmin(admin.ModelAdmin):
    list_display = ('id', 'nome', 'email', 'contacto')
    search_fields = ('nome', 'email', 'contacto')


@admin.register(Reserva)
class ReservaAdmin(admin.ModelAdmin):
    # Campos com "__" atravessam relacoes, por exemplo utilizador__email.
    list_display = ('codigo', 'utilizador', 'voo', 'numero_passageiros', 'status', 'check_in', 'preco_total', 'data_reserva')
    search_fields = ('codigo', 'utilizador__nome', 'utilizador__email', 'voo__origem', 'voo__destino')
    list_filter = ('status', 'check_in', 'data_reserva')
