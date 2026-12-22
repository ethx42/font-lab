# Límites: protocolo del ciclo 2 (trazo prestado)

Fijado antes de escribir el código. Completa `protocolo-fase1.md`; los umbrales no cambian.

- **Base:** motor `64cb97b` (con L1). Se compara `l1` con `l2` en las 6 de trabajo.
- **Reglas inventadas:** `reglas/peine.json`, `hilo.json` y `cola.json`, hechas con `scripts/limites/reglas.py`. Peine: tres mordiscos solo a la izquierda. Hilo: un hilo grueso y uno fino a su derecha, con corte oblicuo. Cola: cintura, muesca arriba y punta abajo.
- **Quién cuenta:** un lector nuevo, sin contexto, con las láminas `l1` y `l2` bajo nombres neutros. Anota pasa, duda o falla en las dos y dice cuál es mejor, letra a letra. La base es su propio recuento de `l1`, no el de la fase 0.
- **Lectura de los umbrales:** «al menos un tercio» se exige a New Rocker y a Monoton por separado. En Bodoni, al menos un fallo menos.
- **Letras cerca de Lab Sans:** las que tienen `toSans < toOwn`. No suben en ninguna fuente.
- **Fuera de L2:** el hueco de la j, la inclinación de Oi y las recetas que se rechazan por proporción o por la unión. Si aparecen, van al registro.
- **Aplicación:** encendida por defecto, porque la medida congelada llama a `completeFrom` sin opciones. Se apaga con una opción. Donde el asta dibujada es lisa, el resultado es idéntico al de L1.
