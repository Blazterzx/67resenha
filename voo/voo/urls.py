"""
URL configuration for voo project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/5.2/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path, include
from django.views.generic import RedirectView

# Este ficheiro define as rotas principais do projeto Django.
# Quando chega um pedido HTTP, o Django procura aqui qual e a view/urlconf
# responsavel por responder a esse caminho.
urlpatterns = [
    # A raiz do site redireciona para a pagina inicial da app companhia.
    path('', RedirectView.as_view(pattern_name='companhia:index', permanent=False)),
    # Liga o painel de administracao automatico do Django.
    path('admin/', admin.site.urls),
    # Tudo o que comeca por /companhia/ passa a ser tratado pelas URLs da app.
    # O namespace permite usar nomes como companhia:index nos redirects/templates.
    path('companhia/', include('companhia.urls', namespace='companhia')),
]
