from django import forms

from .models import Reserva, Voo


class VooForm(forms.ModelForm):
    class Meta:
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
            'data': forms.DateInput(attrs={'type': 'date'}),
            'partida': forms.TimeInput(attrs={'type': 'time'}),
            'chegada': forms.TimeInput(attrs={'type': 'time'}),
            'classe': forms.Select(choices=[
                ('Turistica', 'Turistica'),
                ('Executiva', 'Executiva'),
            ]),
        }

    def clean(self):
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
        numero_passageiros = self.cleaned_data['numero_passageiros']
        if numero_passageiros <= 0:
            raise forms.ValidationError('O numero de passageiros deve ser superior a zero.')
        return numero_passageiros
