# Generated from frontend/src/data/forms.js + Franco
FORMS_DATA = {
  "Emi": {
    "title": "Formulario semanal — Emi",
    "description": "Emi completa esto los viernes.",
    "questions": [
      {
        "num": "00",
        "question": "¿Cargaste el calendario de la semana el domingo a la noche?",
        "type": "options",
        "options": [
          "Sí",
          "No"
        ],
        "is_fusible": True
      },
      {
        "num": "—",
        "question": "Motivo",
        "type": "field"
      },
      {
        "num": "01",
        "question": "¿Cuántas conversaciones se generaron esta semana?",
        "type": "fields",
        "fields": [
          "Total",
          "Pieza que más generó y por qué"
        ]
      },
      {
        "num": "02",
        "question": "¿Se integró la conclusión de ventas de Lucas al calendario de la próxima semana?",
        "type": "options",
        "options": [
          "Sí",
          "No — Lucas no mandó la conclusión todavía",
          "No — llegó pero no encontré cómo bajarlo a contenido"
        ]
      },
      {
        "num": "03",
        "question": "¿Cuántas conversaciones acumulás en el mes hasta hoy?",
        "type": "fields",
        "fields": [
          "Total acumulado",
          "Proyección para cerrar el mes"
        ]
      },
      {
        "num": "04",
        "question": "¿Hay alguna situación que requiere decisión de Juan?",
        "type": "options",
        "options": [
          "No, todo bajo control",
          "Sí"
        ]
      },
      {
        "num": "—",
        "question": "Descripción",
        "type": "field"
      },
      {
        "num": "07",
        "question": "¿Qué objetivos/tareas tenés en mente hacer esta semana?",
        "type": "field"
      }
    ]
  },
  "Maite": {
    "title": "Formulario semanal — Maite",
    "description": "Maite completa esto los viernes.",
    "questions": [
      {
        "num": "00",
        "question": "¿Entregaste las referencias y las ideas de la semana a Emi?",
        "type": "options",
        "options": [
          "Sí",
          "No"
        ],
        "is_fusible": True
      },
      {
        "num": "—",
        "question": "Motivo",
        "type": "field"
      },
      {
        "num": "01",
        "question": "¿Cuántas referencias entregaste esta semana?",
        "type": "options",
        "options": [
          "5 o más",
          "Menos de 5"
        ]
      },
      {
        "num": "—",
        "question": "Motivo",
        "type": "field"
      },
      {
        "num": "02",
        "question": "¿Cuántas ideas de contenido entregaste esta semana?",
        "type": "options",
        "options": [
          "5 o más",
          "Menos de 5"
        ]
      },
      {
        "num": "—",
        "question": "Motivo",
        "type": "field"
      },
      {
        "num": "03",
        "question": "¿Cuántas de tus referencias o ideas se usaron en el calendario de esta semana?",
        "type": "fields",
        "fields": [
          "Número",
          "¿Cuál fue la más útil y por qué?"
        ]
      },
      {
        "num": "04",
        "question": "¿Recibiste la dirección creativa de Emi el lunes?",
        "type": "options",
        "options": [
          "Sí — la recibí y arranqué con dirección clara",
          "No — tuve que pedirla o buscar sin dirección"
        ]
      },
      {
        "num": "—",
        "question": "Motivo",
        "type": "field"
      },
      {
        "num": "05",
        "question": "¿Qué objetivos/tareas tenés en mente hacer esta semana?",
        "type": "field"
      }
    ]
  },
  "Juampi": {
    "title": "Formulario semanal — Juampi",
    "description": "Juampi completa esto los viernes.",
    "questions": [
      {
        "num": "01",
        "question": "¿Hiciste llamadas 1 a 1 esta semana?",
        "type": "options",
        "options": [
          "No — no hubo clientes que lo requirieran",
          "Sí"
        ],
        "is_fusible": True
      },
      {
        "num": "—",
        "question": "¿Con quién y cuál fue el resultado concreto?",
        "type": "field"
      },
      {
        "num": "02",
        "question": "¿Participaste en algún upsell con Ale esta semana?",
        "type": "options",
        "options": [
          "No — no hubo upsells que requirieran visión estratégica (Aclaración: Directamente lo hice solo sin participación de Ale)",
          "Sí — entré y Ale cerró",
          "Sí — entré pero no se cerró todavía"
        ]
      },
      {
        "num": "—",
        "question": "Cliente y situación",
        "type": "field"
      },
      {
        "num": "03",
        "question": "¿Grabaste alguna clase esta semana?",
        "type": "options",
        "options": [
          "Sí",
          "No"
        ]
      },
      {
        "num": "—",
        "question": "Cuál",
        "type": "field"
      },
      {
        "num": "—",
        "question": "Motivo",
        "type": "field"
      },
      {
        "num": "04",
        "question": "¿Hay alguna situación que requiere decisión de Juan?",
        "type": "options",
        "options": [
          "No, todo bajo control",
          "Sí"
        ]
      },
      {
        "num": "—",
        "question": "Descripción + propuesta de solución",
        "type": "field"
      },
      {
        "num": "05",
        "question": "¿Qué objetivos/tareas tenés en mente hacer esta semana?",
        "type": "field"
      }
    ]
  },
  "Ale": {
    "title": "Formulario semanal — Ale",
    "description": "Ale completa esto los viernes.",
    "questions": [
      {
        "num": "00",
        "question": "¿Revisaste el reporte de Mauri y actualizaste el estado de tus acciones en ATV Clients?",
        "type": "options",
        "options": [
          "Sí",
          "No"
        ],
        "is_fusible": True
      },
      {
        "num": "01",
        "question": "¿Cuántos onboardings de Mentoría hiciste esta semana?",
        "type": "options",
        "options": [
          "Ninguno — no entró ningún cliente nuevo",
          "1 o más — completados dentro de los 5 días",
          "Pendiente — cliente nuevo sin onboarding todavía"
        ]
      },
      {
        "num": "—",
        "question": "Nombre del cliente pendiente",
        "type": "field"
      },
      {
        "num": "02",
        "question": "¿Qué clientes están en condición de upsell esta semana?",
        "type": "options_multi",
        "options": [
          "Ninguno por ahora",
          "Sí — cliente con resultado rápido (duplicó o superó facturación)",
          "Sí — cliente llegando al techo del programa actual",
          "Sí — cliente con nuevo desafío que el programa no cubre"
        ]
      },
      {
        "num": "—",
        "question": "Nombre y situación",
        "type": "field"
      },
      {
        "num": "03",
        "question": "¿Qué clientes están en condición de recomprar esta semana?",
        "type": "options_multi",
        "options": [
          "Ninguno por ahora",
          "Sí — cliente que terminó el programa y puede volver a comprar",
          "Sí — cliente con resultado concreto listo para el siguiente nivel"
        ]
      },
      {
        "num": "—",
        "question": "Nombre y situación",
        "type": "field"
      },
      {
        "num": "04",
        "question": "¿Hay clientes en riesgo esta semana?",
        "type": "options_multi",
        "options": [
          "No, todo el portafolio activo",
          "Sí — cliente inactivo más de 7 días",
          "Sí — cliente con queja activa",
          "Sí — cliente con cuota vencida sin resolver"
        ]
      },
      {
        "num": "—",
        "question": "Nombre y situación",
        "type": "field"
      },
      {
        "num": "06",
        "question": "¿Cuánto proyectás cobrar esta semana?",
        "type": "fields",
        "fields": [
          "Proyección en USD",
          "Detalle — quién paga qué"
        ]
      },
      {
        "num": "06",
        "question": "¿Hay alguna situación que requiere decisión de Juan o alguien del equipo?",
        "type": "options",
        "options": [
          "No, todo bajo control",
          "Sí — posible refund",
          "Sí — situación que excede el rol de Ale"
        ]
      },
      {
        "num": "07",
        "question": "¿Qué objetivos/tareas tenés en mente hacer esta semana?",
        "type": "field"
      }
    ]
  },
  "Lucas": {
    "title": "Formulario semanal — Lucas",
    "description": "Lucas completa esto los viernes.",
    "questions": [
      {
        "num": "00",
        "question": "¿Chequeaste que Nick y Andrés cargaron sus reportes en el sistema esta semana?",
        "type": "options",
        "options": [
          "Sí — ambos cargaron",
          "Faltó Nick",
          "Faltó Andrés",
          "Faltaron los dos"
        ],
        "is_fusible": True
      },
      {
        "num": "—",
        "question": "Motivo",
        "type": "field"
      },
      {
        "num": "01",
        "question": "¿Cuántas llamadas dio Nick esta semana?",
        "type": "fields",
        "fields": [
          "Total",
          "Cerradas",
          "Close rate",
          "Total acumulado en el mes"
        ]
      },
      {
        "num": "02",
        "question": "¿Cuántas conversaciones y agendas generó Andrés esta semana?",
        "type": "fields",
        "fields": [
          "Conversaciones",
          "Agendas",
          "Tasa de agendamiento"
        ]
      },
      {
        "num": "03",
        "question": "¿Cuánto cash collected se generó esta semana en ventas nuevas?",
        "type": "fields",
        "fields": [
          "Total",
          "Total acumulado en el mes"
        ]
      },
      {
        "num": "04",
        "question": "¿Mandaste la conclusión semanal para marketing?",
        "type": "options",
        "options": [
          "Sí",
          "No"
        ]
      },
      {
        "num": "—",
        "question": "Objeción más frecuente / Dolor principal / Motivo",
        "type": "field"
      },
      {
        "num": "05",
        "question": "¿Nick presentó los transcripts con objeciones y dolores esta semana?",
        "type": "options",
        "options": [
          "Sí — confirmado",
          "No"
        ]
      },
      {
        "num": "—",
        "question": "Motivo",
        "type": "field"
      },
      {
        "num": "06",
        "question": "¿Hay alguna situación que requiere decisión de Juan?",
        "type": "options",
        "options": [
          "No, todo bajo control",
          "Sí"
        ]
      },
      {
        "num": "—",
        "question": "Descripción",
        "type": "field"
      },
      {
        "num": "07",
        "question": "¿Qué objetivos/tareas tenés en mente hacer esta semana?",
        "type": "field"
      }
    ]
  },
  "Nick": {
    "title": "Formulario semanal — Nick",
    "description": "Nick completa esto los viernes.",
    "questions": [
      {
        "num": "00",
        "question": "¿Cargaste los resultados de las llamadas de la semana en el sistema?",
        "type": "options",
        "options": [
          "Sí",
          "No"
        ],
        "is_fusible": True
      },
      {
        "num": "—",
        "question": "Motivo",
        "type": "field"
      },
      {
        "num": "01",
        "question": "¿Cuántas llamadas diste esta semana?",
        "type": "fields",
        "fields": [
          "Total",
          "Cerradas",
          "Close rate",
          "Total de cierres acumulados en el mes"
        ]
      },
      {
        "num": "02",
        "question": "¿Cuántos seguimientos activos tenés en el pipeline ahora?",
        "type": "fields",
        "fields": [
          "Total",
          "¿Alguno muy cerca de cerrar?"
        ]
      },
      {
        "num": "03",
        "question": "¿Revisaste al menos 3 llamadas propias esta semana?",
        "type": "options",
        "options": [
          "Sí",
          "No"
        ]
      },
      {
        "num": "—",
        "question": "Principal aprendizaje",
        "type": "field"
      },
      {
        "num": "—",
        "question": "Motivo",
        "type": "field"
      },
      {
        "num": "04",
        "question": "¿Pasaste los transcripts con objeciones y dolores a Lucas esta semana?",
        "type": "options",
        "options": [
          "Sí",
          "No"
        ]
      },
      {
        "num": "—",
        "question": "Motivo",
        "type": "field"
      },
      {
        "num": "05",
        "question": "¿Hay alguna situación que requiere decisión de Lucas?",
        "type": "options",
        "options": [
          "No, todo bajo control",
          "Sí"
        ]
      },
      {
        "num": "—",
        "question": "Descripción",
        "type": "field"
      },
      {
        "num": "06",
        "question": "¿Qué objetivos/tareas tenés en mente hacer esta semana?",
        "type": "field"
      }
    ]
  },
  "Andrés": {
    "title": "Formulario semanal — Andrés",
    "description": "Andrés completa esto los viernes.",
    "questions": [
      {
        "num": "00",
        "question": "¿Cargaste el reporte de la semana en el sistema?",
        "type": "options",
        "options": [
          "Sí",
          "No"
        ],
        "is_fusible": True
      },
      {
        "num": "—",
        "question": "Motivo",
        "type": "field"
      },
      {
        "num": "01",
        "question": "¿Cuántas conversaciones abriste esta semana?",
        "type": "fields",
        "fields": [
          "Inbound",
          "Outbound",
          "Total acumulado en el mes"
        ]
      },
      {
        "num": "02",
        "question": "¿Cuántas agendas conseguiste esta semana?",
        "type": "fields",
        "fields": [
          "Total",
          "Tasa de agendamiento (agendas / conversaciones)",
          "Total acumulado en el mes"
        ]
      },
      {
        "num": "03",
        "question": "¿Cómo fue la calidad de los leads que subiste a Nick esta semana?",
        "type": "options",
        "options": [
          "Todos bien calificados — dolor claro, capacidad de inversión y poder de decisión",
          "Algunos no estaban bien calificados"
        ]
      },
      {
        "num": "—",
        "question": "Qué falló en la calificación",
        "type": "field"
      },
      {
        "num": "04",
        "question": "¿Cuál fue el principal freno para no agendar esta semana?",
        "type": "field"
      },
      {
        "num": "05",
        "question": "¿Hay alguna situación que requiere decisión de Lucas?",
        "type": "options",
        "options": [
          "No, todo bajo control",
          "Sí"
        ]
      },
      {
        "num": "—",
        "question": "Descripción",
        "type": "field"
      },
      {
        "num": "06",
        "question": "¿Cuántos seguimientos hiciste esta semana?",
        "type": "fields",
        "fields": [
          "Total"
        ]
      },
      {
        "num": "07",
        "question": "¿Qué objetivos/tareas tenés en mente hacer esta semana?",
        "type": "field"
      }
    ]
  },
  "Mauri": {
    "title": "Formulario semanal — Mauri",
    "description": "Mauri completa esto los viernes.",
    "questions": [
      {
        "num": "00",
        "question": "¿Actualizaste el estado de todos los clientes activos en ATV Clients esta semana?",
        "type": "options",
        "options": [
          "Sí",
          "No"
        ],
        "is_fusible": True
      },
      {
        "num": "—",
        "question": "Motivo",
        "type": "field"
      },
      {
        "num": "01",
        "question": "¿Cuántos clientes están en estado inactivo o inactivo crítico esta semana?",
        "type": "fields",
        "fields": [
          "Total inactivos",
          "Total inactivos críticos (más de 7 días)",
          "Nombres"
        ]
      },
      {
        "num": "02",
        "question": "¿Hay clientes con calls disponibles sin agendar?",
        "type": "options",
        "options": [
          "No, todo agendado",
          "Sí"
        ]
      },
      {
        "num": "—",
        "question": "Cantidad y detalle",
        "type": "field"
      },
      {
        "num": "03",
        "question": "¿Cuántos clientes reportaron resultados concretos esta semana?",
        "type": "fields",
        "fields": [
          "Total",
          "¿Alguno que no tiró win en Discord todavía?"
        ]
      },
      {
        "num": "04",
        "question": "¿Hay alguna situación urgente con algún cliente?",
        "type": "options",
        "options": [
          "No, todo normal",
          "Sí — queja o insatisfacción",
          "Sí — pregunta sin respuesta del equipo",
          "Sí — otro motivo"
        ]
      },
      {
        "num": "—",
        "question": "Nombre del cliente y descripción",
        "type": "field"
      },
      {
        "num": "05",
        "question": "¿Hay clientes con cuotas o vencimientos en los próximos 14 días?",
        "type": "options",
        "options": [
          "No",
          "Sí"
        ]
      },
      {
        "num": "—",
        "question": "Detalle",
        "type": "field"
      },
      {
        "num": "06",
        "question": "¿Hay alguna situación que requiere decisión de Juan?",
        "type": "options",
        "options": [
          "No, todo bajo control",
          "Sí"
        ]
      },
      {
        "num": "—",
        "question": "Descripción",
        "type": "field"
      },
      {
        "num": "07",
        "question": "¿Qué objetivos/tareas tenés en mente hacer esta semana?",
        "type": "field"
      }
    ]
  },
  "Franco": {
    "title": "Formulario semanal — Franco",
    "description": "Franco completa esto los viernes junto con los dos reportes.",
    "questions": [
      {
        "num": "00",
        "question": "¿Entregaste los dos reportes esta semana?",
        "type": "options",
        "options": [
          "Sí — ambos",
          "Solo el de detección",
          "Solo el de progreso",
          "Ninguno → Por qué: _______________"
        ],
        "is_fusible": True
      },
      {
        "num": "01",
        "question": "¿Cuántas fricciones o fallas detectaste esta semana?",
        "type": "fields",
        "fields": [
          "Total detectadas",
          "Cuántas tienen solución propuesta",
          "Cuántas necesitan decisión de Juan"
        ]
      },
      {
        "num": "02",
        "question": "¿Avanzaste en el proyecto activo esta semana?",
        "type": "options",
        "options": [
          "Sí — según lo planeado",
          "Sí, pero más lento de lo esperado → Qué lo frenó: _______________",
          "No avancé → Qué pasó: _______________"
        ]
      },
      {
        "num": "03",
        "question": "¿Hiciste la sesión de formación de infoproductos esta semana?",
        "type": "options",
        "options": [
          "Sí → Qué estudié: _______________",
          "No → Por qué: _______________"
        ]
      },
      {
        "num": "04",
        "question": "¿Hiciste la sesión de proceso con algún miembro del equipo?",
        "type": "options",
        "options": [
          "Sí → Con quién y qué aprendí: _______________",
          "No → Por qué: _______________"
        ]
      },
      {
        "num": "05",
        "question": "¿Hay algo que necesitás de Juan para avanzar la semana que viene?",
        "type": "options",
        "options": [
          "No, tengo todo lo que necesito",
          "Sí → Qué necesito: _______________"
        ]
      },
      {
        "num": "06",
        "question": "¿Necesitás contratar algún talento externo para lo que estás construyendo?",
        "type": "options",
        "options": [
          "No, puedo avanzar con los recursos actuales",
          "Sí → Qué perfil necesito y para qué: _______________"
        ]
      },
      {
        "num": "07",
        "question": "¿Qué vas a construir o resolver la semana que viene?",
        "type": "field"
      }
    ]
  }
}
