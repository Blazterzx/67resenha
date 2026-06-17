import json

from django.core.exceptions import ObjectDoesNotExist
from django.db.models import Q
from django.http import JsonResponse
from django.shortcuts import redirect, render
from django.urls import reverse_lazy
from django.views.generic import CreateView, DetailView, ListView, UpdateView, View
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods

from .forms import ReservaForm, VooForm
from .models import Compania, Reserva, Utilizador, Voo
from .services import ReservaService, VooService


# As views recebem o request do Django e devolvem uma resposta:
# podem renderizar HTML com templates ou responder em JSON para a API.
def index(request):
    return render(request, 'companhia/home.html', {'title': 'AeroBook - Inicio'})


def voos(request):
    # Le filtros vindos da query string, por exemplo /voos/origem=Lisboa.
    filtros = {
        'q': request.GET.get('q', ''),
        'origem': request.GET.get('origem', ''),
        'destino': request.GET.get('destino', ''),
        'data': request.GET.get('data', ''),
        'classe': request.GET.get('classe', ''),
        'companhia': request.GET.get('companhia', ''),
    }
    return render(
        request,
        'companhia/voos.html',
        {
            'title': 'AeroBook - Voos',
            # A view pede os dados ao service e envia o resultado para o template.
            'voos': VooService.listar(filtros),
            'filtros': filtros,
        },
    )


def companias(request):
    return render(request, 'companhia/compania.html', {'title': 'AeroBook - Companhias'})


def reservas(request):
    return render(
        request,
        'companhia/reservas.html',
        {
            'title': 'AeroBook - Reservas',
            # request.GET contem os filtros enviados no URL.
            'reservas': ReservaService.listar(request.GET),
            'filtros': request.GET,
        },
    )


def ajuda(request):
    return render(request, 'companhia/ajuda.html', {'title': 'AeroBook - Ajuda'})


def serializar_voo(voo):
    # Converte um objeto Voo do ORM num dicionario que o JsonResponse consegue enviar.
    return {
        'id': voo.id,
        'origem': voo.origem,
        'destino': voo.destino,
        'data': voo.data.isoformat() if hasattr(voo.data, 'isoformat') else voo.data,
        'partida': voo.partida.strftime('%H:%M') if hasattr(voo.partida, 'strftime') else voo.partida,
        'chegada': voo.chegada.strftime('%H:%M') if hasattr(voo.chegada, 'strftime') else voo.chegada,
        'companhia': voo.companhia.nome,
        'companhiaNipc': voo.companhia_id,
        'classe': voo.classe,
        'lugares': voo.lugares,
        'lugaresDiponiveis': voo.lugares_disponiveis,
        'preco': float(voo.preco),
        'tripulacao': voo.tripulacao,
        'escalas': voo.escalas,
    }


def get_sessao_request(request, dados=None):
    # A sessao ja nao vem de cookies: o frontend envia o email do utilizador ativo.
    email = request.GET.get('email', '').strip()
    if dados:
        email = str(dados.get('email', email)).strip()
    if not email:
        return None
    utilizador = Utilizador.objects.filter(email=email).first()
    if not utilizador:
        return None
    return {
        'id': utilizador.id,
        'email': utilizador.email,
        'nome': utilizador.nome,
    }


def serializar_reserva(reserva):
    # Junta dados da reserva, utilizador e voo num formato usado pela API/frontend.
    voo = reserva.voo
    return {
        'id': reserva.id,
        'codigo': reserva.codigo,
        'utilizador': {
            'id': reserva.utilizador_id,
            'nome': reserva.utilizador.nome,
            'email': reserva.utilizador.email,
        },
        'voo': serializar_voo(voo),
        'numeroPassageiros': reserva.numero_passageiros,
        'dataReserva': reserva.data_reserva.isoformat() if hasattr(reserva.data_reserva, 'isoformat') else reserva.data_reserva,
        'status': reserva.status,
        'checkIn': reserva.check_in,
        'preco': float(reserva.preco_total),
    }


def criar_resposta_sessao(utilizador, status=200):
    # Cria a resposta de login/registo sem gravar cookie de sessao.
    dados_sessao = {
        'id': utilizador.id,
        'email': utilizador.email,
        'nome': utilizador.nome,
    }
    return JsonResponse({'sucesso': True, 'utilizador': dados_sessao}, status=status)


# Comentarios sobre os comandos usados no terminal para trabalhar/verificar o CRUD:
# rg -n "CRUD|crud|CreateView|UpdateView|DeleteView|ListView" voo
#   Procura no projeto onde estao as classes e rotas ligadas ao CRUD.
# rg --files -g "*.py"
#   Lista os ficheiros Python do projeto para encontrar views.py, urls.py, models.py, forms.py e services.py.
# Get-Content -Raw voo\companhia\views.py
#   Mostra o conteudo completo deste ficheiro para analisar as views do CRUD.
# python -m compileall -q voo
#   Verifica se os ficheiros Python continuam sem erros de sintaxe.
# .\.venv\Scripts\python.exe voo\manage.py check
#   Executa a verificacao do Django usando o ambiente virtual correto do projeto.


class VooListView(ListView):
    # ListView trata automaticamente pedidos GET que mostram listas de objetos.
    template_name = 'companhia/voos.html'
    context_object_name = 'voos'

    def get_queryset(self):
        # Define quais voos aparecem na lista, aplicando os filtros do URL.
        return VooService.listar(self.request.GET)

    def get_context_data(self, **kwargs):
        # Acrescenta variaveis extra ao contexto enviado para o template.
        context = super().get_context_data(**kwargs)
        context['title'] = 'AeroBook - Voos'
        context['filtros'] = self.request.GET
        return context


class VooDetailView(DetailView):
    # DetailView mostra um unico objeto, identificado pelo parametro voo_id no URL.
    model = Voo
    template_name = 'companhia/voo_form.html'
    context_object_name = 'voo'
    pk_url_kwarg = 'voo_id'

    def get_object(self, queryset=None):
        # Usa o service em vez do acesso direto ao model para manter o tratamento de erros centralizado.
        return VooService.obter_por_id(self.kwargs['voo_id'])

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context.update({
            'mode': 'detail',
            'page_title': 'Detalhes do voo',
            'submit_label': None,
        })
        return context


class VooCreateView(CreateView):
    # CreateView mostra o formulario e grava um novo Voo quando recebe POST valido.
    model = Voo
    form_class = VooForm
    template_name = 'companhia/voo_form.html'

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context.update({
            'mode': 'create',
            'page_title': 'Novo voo',
            'submit_label': 'Inserir',
        })
        return context

    def get_success_url(self):
        # Depois de criar, redireciona para a pagina de detalhe do voo criado.
        return reverse_lazy('companhia:detalhe_voo', kwargs={'voo_id': self.object.id})


class VooUpdateView(UpdateView):
    # UpdateView reutiliza o mesmo formulario para editar um Voo existente.
    model = Voo
    form_class = VooForm
    template_name = 'companhia/voo_form.html'
    context_object_name = 'voo'
    pk_url_kwarg = 'voo_id'

    def get_object(self, queryset=None):
        return VooService.obter_por_id(self.kwargs['voo_id'])

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context.update({
            'mode': 'edit',
            'page_title': 'Editar voo',
            'submit_label': 'Guardar alteracoes',
        })
        return context

    def get_success_url(self):
        return reverse_lazy('companhia:detalhe_voo', kwargs={'voo_id': self.object.id})


class VooDeleteView(View):
    # View manual para confirmar no GET e apagar no POST.
    template_name = 'companhia/voo_confirm_delete.html'

    def get_voo(self):
        return VooService.obter_por_id(self.kwargs['voo_id'])

    def get(self, request, *args, **kwargs):
        voo = self.get_voo()
        return render(request, self.template_name, {'voo': voo})

    def post(self, request, *args, **kwargs):
        voo = self.get_voo()
        # A alteracao na base de dados fica delegada ao service.
        VooService.apagar(voo)
        return redirect('companhia:voos')


class ReservaListView(ListView):
    # Lista reservas usando filtros e envia-as para o template reservas.html.
    template_name = 'companhia/reservas.html'
    context_object_name = 'reservas'

    def get_queryset(self):
        return ReservaService.listar(self.request.GET)

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context['title'] = 'AeroBook - Reservas'
        context['filtros'] = self.request.GET
        return context


class ReservaDetailView(DetailView):
    # Mostra os detalhes de uma reserva especifica recebida pelo reserva_id do URL.
    model = Reserva
    template_name = 'companhia/reserva_form.html'
    context_object_name = 'reserva'
    pk_url_kwarg = 'reserva_id'

    def get_object(self, queryset=None):
        return ReservaService.obter_por_id(self.kwargs['reserva_id'])

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context.update({
            'mode': 'detail',
            'page_title': 'Detalhes da reserva',
            'submit_label': None,
        })
        return context


class ReservaCreateView(CreateView):
    # Cria reservas pelo formulario Django tradicional.
    model = Reserva
    form_class = ReservaForm
    template_name = 'companhia/reserva_form.html'

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context.update({
            'mode': 'create',
            'page_title': 'Nova reserva',
            'submit_label': 'Inserir',
        })
        return context

    def get_success_url(self):
        return reverse_lazy('companhia:detalhe_reserva', kwargs={'reserva_id': self.object.id})


class ReservaUpdateView(UpdateView):
    # Edita reservas ja existentes usando ReservaForm.
    model = Reserva
    form_class = ReservaForm
    template_name = 'companhia/reserva_form.html'
    context_object_name = 'reserva'
    pk_url_kwarg = 'reserva_id'

    def get_object(self, queryset=None):
        return ReservaService.obter_por_id(self.kwargs['reserva_id'])

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context.update({
            'mode': 'edit',
            'page_title': 'Editar reserva',
            'submit_label': 'Guardar alteracoes',
        })
        return context

    def get_success_url(self):
        return reverse_lazy('companhia:detalhe_reserva', kwargs={'reserva_id': self.object.id})


class ReservaDeleteView(View):
    # Tal como nos voos, separa a confirmacao (GET) da eliminacao real (POST).
    template_name = 'companhia/reserva_confirm_delete.html'

    def get_reserva(self):
        return ReservaService.obter_por_id(self.kwargs['reserva_id'])

    def get(self, request, *args, **kwargs):
        reserva = self.get_reserva()
        return render(request, self.template_name, {'reserva': reserva})

    def post(self, request, *args, **kwargs):
        reserva = self.get_reserva()
        ReservaService.apagar(reserva)
        return redirect('companhia:reservas')


@csrf_exempt
@require_http_methods(['GET', 'POST'])
def api_voos(request):
    # Esta API aceita GET para listar voos e POST para criar um voo via JSON.
    if request.method == 'GET':
        # select_related evita uma query extra por cada voo ao aceder a voo.companhia.
        voos_qs = Voo.objects.select_related('companhia').all().order_by('data', 'partida')

        origem = request.GET.get('origem', '').strip()
        destino = request.GET.get('destino', '').strip()
        data = request.GET.get('data', '').strip()
        classe = request.GET.get('classe', '').strip()
        companhia = request.GET.get('companhia', '').strip()
        voo_id = request.GET.get('id', '').strip()

        if voo_id:
            voos_qs = voos_qs.filter(id=voo_id)
        if origem:
            voos_qs = voos_qs.filter(origem__icontains=origem)
        if destino:
            voos_qs = voos_qs.filter(destino__icontains=destino)
        if data:
            voos_qs = voos_qs.filter(data=data)
        if classe:
            voos_qs = voos_qs.filter(classe=classe)
        if companhia:
            # Procura a companhia pelo nome ou pelo NIPC.
            voos_qs = voos_qs.filter(
                Q(companhia__nome__icontains=companhia)
                | Q(companhia__nipc__icontains=companhia)
            )

        return JsonResponse({'voos': [serializar_voo(voo) for voo in voos_qs]})

    try:
        # O corpo do POST vem em JSON e precisa de ser convertido para dicionario Python.
        dados = json.loads(request.body.decode('utf-8'))
    except json.JSONDecodeError:
        return JsonResponse({'sucesso': False, 'msg': 'Dados invalidos.'}, status=400)

    campos_obrigatorios = ['origem', 'destino', 'data', 'partida', 'chegada', 'companhia', 'classe', 'lugares', 'preco']
    if any(not str(dados.get(campo, '')).strip() for campo in campos_obrigatorios):
        return JsonResponse({'sucesso': False, 'msg': 'Preencha todos os campos obrigatorios.'}, status=400)

    companhia_texto = str(dados['companhia']).strip()
    # Aceita a companhia tanto pelo NIPC como por parte do nome.
    companhia_obj = (
        Compania.objects.filter(nipc=companhia_texto).first()
        or Compania.objects.filter(nome__icontains=companhia_texto).first()
    )
    if not companhia_obj:
        return JsonResponse({'sucesso': False, 'msg': 'Companhia nao encontrada na base de dados.'}, status=400)

    try:
        lugares = int(dados['lugares'])
        preco = float(dados['preco'])
    except (TypeError, ValueError):
        return JsonResponse({'sucesso': False, 'msg': 'Lugares e preco devem ser numeros validos.'}, status=400)

    if lugares <= 0 or preco < 0:
        return JsonResponse({'sucesso': False, 'msg': 'Lugares e preco invalidos.'}, status=400)

    voo = Voo.objects.create(
        # objects.create insere uma nova linha na tabela ligada ao model Voo.
        origem=str(dados['origem']).strip(),
        destino=str(dados['destino']).strip(),
        data=dados['data'],
        partida=dados['partida'],
        chegada=dados['chegada'],
        companhia=companhia_obj,
        classe=str(dados['classe']).strip(),
        lugares=lugares,
        lugares_disponiveis=lugares,
        preco=preco,
        tripulacao=str(dados.get('tripulacao', '')).strip(),
        escalas=str(dados.get('escalas', 'Direto') or 'Direto').strip(),
    )

    return JsonResponse({'sucesso': True, 'voo': serializar_voo(voo)}, status=201)


@csrf_exempt
@require_http_methods(['GET', 'POST'])
def api_reservas(request):
    if request.method == 'GET':
        sessao = get_sessao_request(request)
        if not sessao:
            return JsonResponse({'sucesso': False, 'msg': 'Faca login para gerir reservas.'}, status=401)
        if sessao.get('email') == 'admin@aerobook.pt':
            reservas_qs = ReservaService.listar({})
        else:
            # Lista apenas as reservas do email guardado na sessao.
            reservas_qs = ReservaService.listar({'email': sessao.get('email', '')})
        return JsonResponse({
            'sucesso': True,
            'reservas': [serializar_reserva(reserva) for reserva in reservas_qs],
        })

    try:
        dados = json.loads(request.body.decode('utf-8'))
    except json.JSONDecodeError:
        return JsonResponse({'sucesso': False, 'msg': 'Dados invalidos.'}, status=400)

    sessao = get_sessao_request(request, dados)
    if not sessao:
        return JsonResponse({'sucesso': False, 'msg': 'Faca login para gerir reservas.'}, status=401)

    try:
        # A criacao usa o service para validar lugares e atualizar a disponibilidade em transacao.
        reserva = ReservaService.criar(
            sessao=sessao,
            voo_id=dados.get('vooId'),
            numero_passageiros=dados.get('numeroPassageiros', 1),
        )
    except ObjectDoesNotExist:
        return JsonResponse({'sucesso': False, 'msg': 'Voo nao encontrado.'}, status=404)
    except ValueError as exc:
        return JsonResponse({'sucesso': False, 'msg': str(exc)}, status=400)

    return JsonResponse({
        'sucesso': True,
        'codigo': reserva.codigo,
        'reserva': serializar_reserva(reserva),
        'msg': 'Reserva criada.',
    }, status=201)


@csrf_exempt
@require_http_methods(['POST'])
def api_check_in(request):
    # Endpoint chamado pelo frontend para marcar uma reserva como check-in feito.
    try:
        dados = json.loads(request.body.decode('utf-8'))
    except json.JSONDecodeError:
        return JsonResponse({'sucesso': False, 'msg': 'Dados invalidos.'}, status=400)

    codigo = str(dados.get('codigo', '')).strip()
    if not codigo:
        return JsonResponse({'sucesso': False, 'msg': 'Indique o codigo da reserva.'}, status=400)

    try:
        reserva = ReservaService.check_in(codigo)
    except ObjectDoesNotExist:
        return JsonResponse({'sucesso': False, 'msg': 'Reserva nao encontrada.'}, status=404)

    return JsonResponse({'sucesso': True, 'reserva': serializar_reserva(reserva)})


@csrf_exempt
@require_http_methods(['POST'])
def api_login(request):
    # Login simples: compara email e password guardados no model Utilizador.
    try:
        dados = json.loads(request.body.decode('utf-8'))
    except json.JSONDecodeError:
        return JsonResponse({'sucesso': False, 'msg': 'Dados invalidos.'}, status=400)

    email = str(dados.get('email', '')).strip()
    password = str(dados.get('password', ''))

    if not email or not password:
        return JsonResponse({'sucesso': False, 'msg': 'Preencha email e password.'}, status=400)

    utilizador = Utilizador.objects.filter(email=email).first()
    # first() devolve None se nao encontrar nenhum utilizador.
    if not utilizador or utilizador.password != password:
        return JsonResponse({'sucesso': False, 'msg': 'Email ou password errados.'}, status=401)

    return criar_resposta_sessao(utilizador)


@csrf_exempt
@require_http_methods(['POST'])
def api_registar(request):
    # Registo via JSON: cria Utilizador e devolve a mesma resposta de sessao do login.
    try:
        dados = json.loads(request.body.decode('utf-8'))
    except json.JSONDecodeError:
        return JsonResponse({'sucesso': False, 'msg': 'Dados invalidos.'}, status=400)

    nome = str(dados.get('nome', '')).strip()
    email = str(dados.get('email', '')).strip()
    password = str(dados.get('password', ''))
    contacto = str(dados.get('contacto', '')).strip()

    if not nome or not email or not password:
        return JsonResponse({'sucesso': False, 'msg': 'Preencha nome, email e password.'}, status=400)
    if Utilizador.objects.filter(email=email).exists():
        return JsonResponse({'sucesso': False, 'msg': 'Email ja registado.'}, status=400)

    utilizador = Utilizador.objects.create(
        nome=nome,
        email=email,
        password=password,
        contacto=contacto,
    )
    return criar_resposta_sessao(utilizador, status=201)


@csrf_exempt
@require_http_methods(['POST'])
def api_logout(request):
    # Logout nao usa cookie de sessao; apaga cookies antigas se ainda existirem no browser.
    response = JsonResponse({'sucesso': True})
    response.delete_cookie('aerobook_sessao', path='/')
    response.delete_cookie('csrftoken', path='/')
    return response


def listar_companias(request):
    # View simples que consulta todas as companhias e renderiza uma tabela/lista.
    companias = Compania.objects.all()
    return render(request, 'companhia/listar_companias.html',
                  {'title': 'Listar Companias', 'request': request, 'companias': companias})
