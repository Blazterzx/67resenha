from django.apps import AppConfig


# Configuracao da app companhia. O Django usa esta classe quando a app e
# adicionada ao INSTALLED_APPS em settings.py.
class CompanhiaConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'companhia'
