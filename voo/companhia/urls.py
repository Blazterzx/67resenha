from django.urls import path
from . import views

# app_name cria o namespace "companhia", usado em reverse_lazy, redirects e templates.
app_name = 'companhia'

# Cada path liga um URL a uma view.
# Views baseadas em classes usam .as_view() para o Django as tratar como funcoes.
urlpatterns = [
    path('', views.index, name='index'),
    path('voos/', views.VooListView.as_view(), name='voos'),
    path('voo/novo/', views.VooCreateView.as_view(), name='criar_voo'),
    path('voo/<int:voo_id>/', views.VooDetailView.as_view(), name='detalhe_voo'),
    path('voo/<int:voo_id>/editar/', views.VooUpdateView.as_view(), name='editar_voo'),
    path('voo/<int:voo_id>/apagar/', views.VooDeleteView.as_view(), name='apagar_voo'),
    path('companhias/', views.companias, name='companias'),
    path('reservas/', views.ReservaListView.as_view(), name='reservas'),
    path('reserva/novo/', views.ReservaCreateView.as_view(), name='criar_reserva'),
    path('reserva/<int:reserva_id>/', views.ReservaDetailView.as_view(), name='detalhe_reserva'),
    path('reserva/<int:reserva_id>/editar/', views.ReservaUpdateView.as_view(), name='editar_reserva'),
    path('reserva/<int:reserva_id>/apagar/', views.ReservaDeleteView.as_view(), name='apagar_reserva'),
    path('ajuda/', views.ajuda, name='ajuda'),
    path('api/voos/', views.api_voos, name='api_voos'),
    path('api/reservas/', views.api_reservas, name='api_reservas'),
    path('api/reservas/check-in/', views.api_check_in, name='api_check_in'),
    path('api/auth/login/', views.api_login, name='api_login'),
    path('api/auth/registar/', views.api_registar, name='api_registar'),
    path('api/auth/logout/', views.api_logout, name='api_logout'),
]
