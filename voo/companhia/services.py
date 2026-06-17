from django.core.exceptions import ObjectDoesNotExist
from django.db import DatabaseError, transaction
from django.db.models import Q
from django.http import Http404
from django.utils import timezone

from .models import Reserva, Utilizador, Voo


# Services concentram regras de negocio e consultas ao ORM.
# Assim as views ficam mais simples e nao repetem codigo de base de dados.
class VooService:
    @staticmethod
    def listar(filtros=None):
        filtros = filtros or {}

        try:
            # select_related carrega a companhia no mesmo SELECT, evitando queries extra no template/API.
            voos = Voo.objects.select_related('companhia').all().order_by('data', 'partida')

            pesquisa = filtros.get('q', '').strip()
            origem = filtros.get('origem', '').strip()
            destino = filtros.get('destino', '').strip()
            data = filtros.get('data', '').strip()
            classe = filtros.get('classe', '').strip()
            companhia = filtros.get('companhia', '').strip()

            if pesquisa:
                # Q permite juntar varias condicoes OR na mesma pesquisa.
                voos = voos.filter(
                    Q(origem__icontains=pesquisa)
                    | Q(destino__icontains=pesquisa)
                    | Q(companhia__nome__icontains=pesquisa)
                    | Q(companhia__nipc__icontains=pesquisa)
                )
            if origem:
                voos = voos.filter(origem__icontains=origem)
            if destino:
                voos = voos.filter(destino__icontains=destino)
            if data:
                voos = voos.filter(data=data)
            if classe:
                voos = voos.filter(classe=classe)
            if companhia:
                voos = voos.filter(
                    Q(companhia__nome__icontains=companhia)
                    | Q(companhia__nipc__icontains=companhia)
                )

            return voos
        except DatabaseError as exc:
            raise Http404('Nao foi possivel obter a lista de voos.') from exc

    @staticmethod
    def obter_por_id(voo_id):
        try:
            # get devolve um unico voo; se nao existir, a excecao e convertida em Http404.
            return Voo.objects.select_related('companhia').get(id=voo_id)
        except ObjectDoesNotExist as exc:
            raise Http404('Voo nao encontrado.') from exc
        except DatabaseError as exc:
            raise Http404('Nao foi possivel obter os dados do voo.') from exc

    @staticmethod
    def apagar(voo):
        try:
            voo.delete()
        except DatabaseError as exc:
            raise Http404('Nao foi possivel apagar o voo.') from exc


class ReservaService:
    @staticmethod
    def listar(filtros=None):
        filtros = filtros or {}

        try:
            # Carrega utilizador, voo e companhia para listar reservas sem muitas queries separadas.
            reservas = Reserva.objects.select_related('utilizador', 'voo', 'voo__companhia').all().order_by('-data_reserva')

            email = filtros.get('email', '').strip()
            pesquisa = filtros.get('q', '').strip()
            status = filtros.get('status', '').strip()

            if email:
                reservas = reservas.filter(utilizador__email=email)
            if pesquisa:
                reservas = reservas.filter(
                    Q(codigo__icontains=pesquisa)
                    | Q(utilizador__nome__icontains=pesquisa)
                    | Q(utilizador__email__icontains=pesquisa)
                    | Q(voo__origem__icontains=pesquisa)
                    | Q(voo__destino__icontains=pesquisa)
                    | Q(voo__companhia__nome__icontains=pesquisa)
                )
            if status:
                reservas = reservas.filter(status=status)

            return reservas
        except DatabaseError as exc:
            raise Http404('Nao foi possivel obter a lista de reservas.') from exc

    @staticmethod
    def obter_por_id(reserva_id):
        try:
            return Reserva.objects.select_related('utilizador', 'voo', 'voo__companhia').get(id=reserva_id)
        except ObjectDoesNotExist as exc:
            raise Http404('Reserva nao encontrada.') from exc
        except DatabaseError as exc:
            raise Http404('Nao foi possivel obter os dados da reserva.') from exc

    @staticmethod
    def obter_ou_criar_utilizador(sessao):
        # A sessao recebida do frontend identifica o utilizador que esta a fazer a reserva.
        email = sessao.get('email', '').strip()
        if not email:
            raise ValueError('Sessao sem email.')

        utilizador, _ = Utilizador.objects.get_or_create(
            email=email,
            # defaults so sao usados se o utilizador ainda nao existir.
            defaults={
                'nome': sessao.get('nome') or email,
                'password': '',
                'contacto': '',
            },
        )
        return utilizador

    @staticmethod
    def criar(sessao, voo_id, numero_passageiros):
        try:
            numero_passageiros = int(numero_passageiros)
        except (TypeError, ValueError) as exc:
            raise ValueError('Numero de passageiros invalido.') from exc

        if numero_passageiros <= 0:
            raise ValueError('Numero de passageiros invalido.')

        # atomic garante que criar a reserva e descontar lugares acontece tudo junto.
        # Se houver erro, a base de dados volta ao estado anterior.
        with transaction.atomic():
            utilizador = ReservaService.obter_ou_criar_utilizador(sessao)
            # select_for_update bloqueia o voo durante a transacao para evitar vender os mesmos lugares duas vezes.
            voo = Voo.objects.select_for_update().select_related('companhia').get(id=voo_id)

            if voo.lugares_disponiveis < numero_passageiros:
                raise ValueError('Lugares insuficientes.')

            codigo = 'RES' + timezone.now().strftime('%Y%m%d%H%M%S%f')[-12:]
            reserva = Reserva.objects.create(
                codigo=codigo,
                utilizador=utilizador,
                voo=voo,
                numero_passageiros=numero_passageiros,
                status='confirmada',
                check_in=False,
                preco_total=voo.preco * numero_passageiros,
            )
            voo.lugares_disponiveis -= numero_passageiros
            voo.save(update_fields=['lugares_disponiveis'])
            return reserva

    @staticmethod
    def check_in(codigo):
        # O check-in so e permitido em reservas confirmadas, ainda sem check-in
        # e cujo voo ainda nao passou.
        reserva = Reserva.objects.select_related('voo').get(codigo=codigo)
        if reserva.status != 'confirmada':
            raise ValueError('Esta reserva nao esta confirmada.')
        if reserva.check_in:
            raise ValueError('O check-in desta reserva ja foi realizado.')
        if reserva.voo.data < timezone.localdate():
            raise ValueError('O voo desta reserva ja passou.')
        reserva.check_in = True
        reserva.save(update_fields=['check_in'])
        return reserva

    @staticmethod
    def apagar(reserva):
        try:
            reserva.delete()
        except DatabaseError as exc:
            raise Http404('Nao foi possivel apagar a reserva.') from exc
