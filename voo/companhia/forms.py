from django import forms

from .models import Compania, Reserva, Voo


# Formulario usado apenas para criar uma companhia nova.
class CompaniaForm(forms.ModelForm):
    class Meta:
        model = Compania
        fields = [
            'nipc',
            'nome',
            'endereco',
        ]
        labels = {
            'nipc': 'NIPC',
            'nome': 'Nome',
            'endereco': 'Endereco',
        }

    def clean_nipc(self):
        # O NIPC funciona como chave primaria e nao pode ser repetido.
        nipc = self.cleaned_data['nipc'].strip()
        if Compania.objects.filter(nipc=nipc).exists():
            raise forms.ValidationError('Ja existe uma companhia com este NIPC.')
        return nipc


# Formulario separado para permitir manter o NIPC original durante a edicao.
class CompaniaUpdateForm(forms.ModelForm):
    class Meta:
        model = Compania
        fields = [
            'nipc',
            'nome',
            'endereco',
        ]
        labels = {
            'nipc': 'NIPC',
            'nome': 'Nome',
            'endereco': 'Endereco',
        }

    def __init__(self, *args, **kwargs):
        # nipc_original permite distinguir o registo atual de outro NIPC existente.
        self.nipc_original = kwargs.pop('nipc_original', None)
        super().__init__(*args, **kwargs)

    def clean_nipc(self):
        # So procura duplicados quando o utilizador tenta mudar o NIPC.
        nipc = self.cleaned_data['nipc'].strip()
        if (
            nipc != self.nipc_original
            and Compania.objects.filter(nipc=nipc).exists()
        ):
            raise forms.ValidationError('Ja existe uma companhia com este NIPC.')
        return nipc


# ModelForm cria formularios HTML ligados diretamente aos campos do model Voo.
class VooForm(forms.ModelForm):
    class Meta:
        # O Django usa este model e estes fields para gerar e validar o formulario.
        model = Voo
        fields = [
            'origem',
            'destino',
            'data',
            'partida',
            'chegada',
            'companhia',
            'classe',
            'lugares',
            'lugares_disponiveis',
            'preco',
            'tripulacao',
            'escalas',
        ]
        labels = {
            'origem': 'Origem',
            'destino': 'Destino',
            'data': 'Data',
            'partida': 'Partida',
            'chegada': 'Chegada',
            'companhia': 'Companhia',
            'classe': 'Classe',
            'lugares': 'Lugares',
            'lugares_disponiveis': 'Lugares disponiveis',
            'preco': 'Preco',
            'tripulacao': 'Tripulacao',
            'escalas': 'Escalas',
        }
        widgets = {
            # Widgets definem o tipo de input HTML mostrado no template.
            'data': forms.DateInput(attrs={'type': 'date'}),
            'partida': forms.TimeInput(attrs={'type': 'time'}),
            'chegada': forms.TimeInput(attrs={'type': 'time'}),
            'classe': forms.Select(choices=[
                ('Turistica', 'Turistica'),
                ('Executiva', 'Executiva'),
            ]),
        }

    def clean(self):
        # clean() permite validar regras que dependem de mais do que um campo.
        cleaned_data = super().clean()
        lugares = cleaned_data.get('lugares')
        lugares_disponiveis = cleaned_data.get('lugares_disponiveis')

        if lugares is not None and lugares < 0:
            self.add_error('lugares', 'O numero de lugares nao pode ser negativo.')
        if lugares_disponiveis is not None and lugares_disponiveis < 0:
            self.add_error('lugares_disponiveis', 'Os lugares disponiveis nao podem ser negativos.')
        if (
            lugares is not None
            and lugares_disponiveis is not None
            and lugares_disponiveis > lugares
        ):
            self.add_error('lugares_disponiveis', 'Os lugares disponiveis nao podem exceder os lugares totais.')

        return cleaned_data


# Formulario ligado ao model Reserva, usado nas views de criar/editar reservas.
class ReservaForm(forms.ModelForm):
    class Meta:
        model = Reserva
        fields = [
            'codigo',
            'utilizador',
            'voo',
            'numero_passageiros',
            'status',
            'check_in',
            'preco_total',
        ]
        labels = {
            'codigo': 'Codigo',
            'utilizador': 'Utilizador',
            'voo': 'Voo',
            'numero_passageiros': 'Numero de passageiros',
            'status': 'Estado',
            'check_in': 'Check-in',
            'preco_total': 'Preco total',
        }
        widgets = {
            'status': forms.Select(choices=[
                ('confirmada', 'Confirmada'),
                ('cancelada', 'Cancelada'),
            ]),
        }

    def clean_numero_passageiros(self):
        # Validacao especifica deste campo antes de gravar a reserva.
        numero_passageiros = self.cleaned_data['numero_passageiros']
        if numero_passageiros <= 0:
            raise forms.ValidationError('O numero de passageiros deve ser superior a zero.')
        return numero_passageiros
