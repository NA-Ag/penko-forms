// Each item pairs the two original labels. A question's choice order is shared.
const categories=['Essentials|Básicos','Teaching|Enseñanza','Quizzes|Pruebas','Community|Comunidad','Work|Trabajo','Planning|Planificación']
const localPair=s=>s.split('|')[es?1:0]||s.split('|')[0]
const catalogue=[
 [1,'Exit ticket|Boleto de salida','short:Today’s topic|Tema de hoy','rating:How confident do you feel?|¿Qué tanta confianza tienes?','long:Explain one idea in your own words.|Explica una idea con tus propias palabras.','long:What should we revisit?|¿Qué debemos repasar?'],
 [1,'Reading journal|Diario de lectura','short:Book title|Título del libro','number:Pages read|Páginas leídas','short:Whose perspective shapes this chapter?|¿Desde qué perspectiva se narra este capítulo?','long:Quote a clue and predict what happens next.|Cita una pista y predice lo que ocurrirá.'],
 [1,'Peer review|Revisión entre pares','short:Project title|Título del proyecto','rating:Clarity of the main idea|Claridad de la idea principal','long:Which example worked best and why?|¿Qué ejemplo funcionó mejor y por qué?','long:Suggest one specific revision.|Sugiere un cambio concreto.'],
 [1,'Lab notebook|Cuaderno de laboratorio','date:Experiment date|Fecha del experimento','short:Research question|Pregunta de investigación','long:Prediction and reasoning|Predicción y razonamiento','long:What changed and what stayed constant?|¿Qué cambió y qué se mantuvo constante?','long:Observations and measurements|Observaciones y mediciones','long:Did the evidence support the prediction?|¿La evidencia apoyó la predicción?'],
 [1,'Independent study|Estudio independiente','short:Weekly goal|Meta semanal','date:Review date|Fecha de revisión','number:Minutes practiced|Minutos de práctica','multiple:Resources used|Recursos utilizados:Book|Libro:Video:Practice set|Ejercicios:Other|Otro','long:What can you now do independently?|¿Qué puedes hacer ahora sin ayuda?'],
 [2,'Everyday fractions|Fracciones cotidianas','number:Half of 18|La mitad de 18=9','choice:Which is larger?|¿Cuál es mayor?:1/3:1/2:1/4=1/2','number:Three quarters of 20|Tres cuartos de 20=15','choice:Two of eight equal pieces|Dos de ocho partes iguales:1/2:1/4:1/8=1/4'],
 [2,'Geometry basics|Geometría básica','number:Sides of a hexagon|Lados de un hexágono=6','number:Degrees in a right angle|Grados de un ángulo recto=90','choice:Which shape has no corners?|¿Qué figura no tiene esquinas?:Square|Cuadrado:Circle|Círculo:Triangle|Triángulo=Circle|Círculo','number:Area of a 3 × 7 rectangle|Área de un rectángulo de 3 × 7=21'],
 [2,'Pattern detective|Detective de patrones','number:2, 4, 8, 16, …=32','number:1, 4, 9, 16, …=25','number:90, 81, 72, 63, …=54','choice:AB, BC, CD, …:CE:DE:DD=DE'],
 [2,'Money math|Cálculos con dinero','number:Change from 100 after spending 37|Cambio de 100 al gastar 37=63','number:Cost of four tickets at 12 each|Costo de cuatro boletos de 12 cada uno=48','number:Price after a 10% discount on 80|Precio con 10% de descuento sobre 80=72','number:Months to save 150 at 25 per month|Meses para ahorrar 150 a 25 por mes=6'],
 [2,'Time and distance|Tiempo y distancia','number:Minutes in two hours|Minutos en dos horas=120','number:Seconds in half a minute|Segundos en medio minuto=30','number:Metres in 3 km|Metros en 3 km=3000','number:Kilometres in 2 hours at 5 km/h|Kilómetros en 2 horas a 5 km/h=10'],
 [3,'Volunteer availability|Disponibilidad de voluntariado','short:Preferred name|Nombre preferido','multiple:Available days|Días disponibles:Friday|Viernes:Saturday|Sábado:Sunday|Domingo','choice:Preferred shift|Turno preferido:Morning|Mañana:Afternoon|Tarde:Either|Cualquiera','long:Which tasks could you help with?|¿En qué tareas podrías ayudar?'],
 [3,'Neighbourhood priorities|Prioridades del barrio','choice:First priority|Primera prioridad:Paths|Senderos:Lighting|Iluminación:Parks|Parques:Transport|Transporte','short:Area or landmark|Zona o punto de referencia','rating:How urgent is this?|¿Qué tan urgente es?','long:Describe a small first step.|Describe un primer paso pequeño.'],
 [3,'Club meeting|Reunión del club','date:Suggested date|Fecha sugerida','choice:Meeting format|Modalidad:In person|Presencial:Remote|A distancia:Either|Cualquiera','short:Proposed agenda item|Tema propuesto','number:Minutes needed|Minutos necesarios'],
 [3,'Book request|Solicitud de libro','short:Title|Título','short:Author|Autor','choice:Preferred format|Formato preferido:Print|Impreso:Digital:Audio','long:Why should the library add it?|¿Por qué debería incorporarlo la biblioteca?'],
 [4,'Project retrospective|Retrospectiva del proyecto','short:Milestone|Hito','rating:How clear were our goals?|¿Qué tan claras eran las metas?','long:What should we keep doing?|¿Qué debemos seguir haciendo?','long:What slowed us down?|¿Qué nos retrasó?','short:One change for next time|Un cambio para la próxima vez'],
 [4,'Issue report|Informe de incidencias','short:What went wrong?|¿Qué salió mal?','choice:Frequency|Frecuencia:Once|Una vez:Sometimes|A veces:Always|Siempre','short:Device and version|Dispositivo y versión','long:Steps to repeat|Pasos para reproducir','long:Expected result|Resultado esperado','long:Actual result|Resultado real'],
 [4,'Training needs|Necesidades de capacitación','short:Skill to develop|Habilidad por desarrollar','rating:Current confidence|Confianza actual','multiple:Preferred activities|Actividades preferidas:Demonstration|Demostración:Practice|Práctica:Reading|Lectura','long:What task should you be able to complete?|¿Qué tarea quieres poder completar?'],
 [5,'Trip budget|Presupuesto de viaje','number:Travel cost|Costo de transporte','number:Lodging|Alojamiento','number:Food|Alimentos','total:Travel and lodging|Transporte y alojamiento:1:+:2','total:Trip total|Total del viaje:4:+:3'],
 [5,'Inventory check|Control de inventario','short:Item|Artículo','number:Opening stock|Existencias iniciales','number:Received|Entradas','number:Used|Salidas','total:Available before use|Disponible antes del uso:2:+:3','total:Closing stock|Existencias finales:5:-:4'],
 [5,'Meeting actions|Acuerdos de reunión','date:Meeting date|Fecha de reunión','short:Decision|Decisión','long:Next action|Próxima acción','short:Responsible team|Equipo responsable','date:Due date|Fecha límite','choice:Status|Estado:Planned|Pendiente:In progress|En curso:Done|Completado']
]
function expandTemplate(i,f){
 const [category,name,...items]=catalogue[i-5]
 f.theme=['iris','sea','ink','forest','rose','iris'][category]
 items.forEach((entry,n)=>{
  const [spec,key]=entry.split('=')
  const [type,label,...opts]=spec.split(':')
  const q=question(type,localPair(label),type==='total'?[]:opts.map(localPair))
  if(key){q.required=true;q.key=localPair(key)}
  if(type==='total')q.math={a:f.questions[opts[0]-1].id,op:opts[1],b:f.questions[opts[2]-1].id}
  if(n===3&&items.length>=5)q.page=true
  f.questions.push(q)
 })
}
