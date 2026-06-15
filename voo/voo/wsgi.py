"""
WSGI config for voo project.

It exposes the WSGI callable as a module-level variable named ``application``.

For more information on this file, see
https://docs.djangoproject.com/en/5.2/howto/deployment/wsgi/
"""

import os

from django.core.wsgi import get_wsgi_application

# Liga este ficheiro as configuracoes do projeto antes de criar a aplicacao WSGI.
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'voo.settings')

# WSGI e usado por servidores web tradicionais para publicar o Django em producao.
application = get_wsgi_application()
