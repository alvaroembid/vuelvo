// Buscador de pueblos: un campo de texto con sugerencias de municipios.
import { buscarMunicipios } from './municipios.js';
import { escapar } from './ui.js';

export function montarBuscador(contenedor, { placeholder = 'Escribe el nombre del pueblo', alElegir }) {
  contenedor.innerHTML = `
    <div class="buscador">
      <input type="search" class="buscador-campo" placeholder="${escapar(placeholder)}" autocomplete="off" autocapitalize="words" aria-label="Buscar pueblo" />
      <ul class="buscador-lista" role="listbox" hidden></ul>
    </div>`;
  const campo = contenedor.querySelector('.buscador-campo');
  const lista = contenedor.querySelector('.buscador-lista');
  let resultados = [];
  let turno = 0;

  campo.addEventListener('input', async () => {
    const mio = ++turno;
    const texto = campo.value;
    if (texto.trim().length < 2) { lista.hidden = true; return; }
    const encontrados = await buscarMunicipios(texto);
    if (mio !== turno) return; // llegó otra búsqueda más nueva
    resultados = encontrados;
    lista.innerHTML = resultados.length
      ? resultados.map((m, i) => `
          <li role="option"><button type="button" data-i="${i}">
            <span class="buscador-nombre">${escapar(m.nombre)}</span>
            <span class="buscador-provincia">${escapar(m.provincia)}</span>
          </button></li>`).join('')
      : '<li class="buscador-vacio">No encontramos ese pueblo. Prueba con otra forma de escribirlo.</li>';
    lista.hidden = false;
  });

  lista.addEventListener('click', (e) => {
    const boton = e.target.closest('button[data-i]');
    if (!boton) return;
    const m = resultados[Number(boton.dataset.i)];
    campo.value = '';
    lista.hidden = true;
    alElegir(m);
  });

  return { enfocar: () => campo.focus() };
}
