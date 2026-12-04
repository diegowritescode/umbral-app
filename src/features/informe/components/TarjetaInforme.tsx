import { View } from 'react-native';
import { Chip, Tarjeta, Texto } from '@/shared/ui';
import { NOMBRE_AREA, NOMBRE_TIPO_ERROR } from '@/shared/model/ingles';
import { useInformeSemanal } from '../hooks/useInformeSemanal';
import type {
  AccionDelPlan,
  SeguimientoDelPlan,
  TemaDebil,
  TemaDeLaSemana,
  VozDelInforme,
} from '../api/esquemas';
import {
  comparacionDeErrores,
  lineaDeCategoria,
  lineaDeErrores,
  lineaDePeajes,
  lineaDePreguntasDelNivel,
  lineaDeSuaves,
  lineaDeVoz,
  lineasDeEscalon,
  TENDENCIA,
} from '../model/voz';
import { hayAlgoDelEscudo, lineasDelEscudo } from '../model/escudo';

/**
 * Where this learner stands, once a week.
 *
 * The figures come from `datos`, which is what the server handed the
 * model, and never from the prose. The model is not allowed a number
 * — the schema it answers with has no numeric field — and reading one
 * out of `resumen` here would give back exactly what that rule was
 * protecting.
 *
 * The plan names what to do. Each action carries an area and a topic,
 * which is how next week's report can say whether it was done.
 */

/* What each kind of wrong option means lives with the rest of the
   English vocabulary (`NOMBRE_TIPO_ERROR`): the item generator names
   the distractor types, the report repeats them in plain words. */
const ERROR_LEGIBLE = NOMBRE_TIPO_ERROR;

export function TarjetaInforme() {
  const { informe, cargando, fallo } = useInformeSemanal();

  /* Nothing while it loads: this sits below the level card on a
     screen that already has something to read, and a skeleton for a
     card that may not exist is a promise the screen might not keep. */
  if (cargando || fallo) return null;

  if (!informe) return <SinInforme />;

  const { datos } = informe;

  return (
    <View className="gap-3">
      <View className="flex-row items-baseline justify-between gap-3">
        <Texto estilo="rotulo">Cómo vas</Texto>
        <Texto estilo="apoyo">{informe.semana}</Texto>
      </View>

      {/* The exam pace chip («64 s por pregunta») lived here. It came
          from AICFES and measured against an exam Umbral does not have
          (backend ADR 0057). Old reports still carry the figures; they
          are read and ignored. */}
      <Tarjeta className="gap-3">
        <Texto estilo="cuerpo">{informe.resumen}</Texto>
      </Tarjeta>

      {/* The calls first: speaking is what Umbral is for. Absent on
          reports written before the voice existed. */}
      {datos.voz ? <SeccionVoz voz={datos.voz} /> : null}

      {/* The shield's week (backend ADR 0061): only when there is
          something to say, after the calls. */}
      {datos.escudo && hayAlgoDelEscudo(datos.escudo) ? (
        <View className="gap-2">
          <Texto estilo="rotulo">Tu escudo</Texto>
          <Tarjeta variante="plana" className="gap-2">
            {lineasDelEscudo(datos.escudo).map((linea) => (
              <Texto key={linea} estilo="apoyo">
                {linea}
              </Texto>
            ))}
          </Tarjeta>
        </View>
      ) : null}

      {/* Last week's plan first: it is the only part that asks «did you
          do what we agreed», and burying it under new findings is how
          a plan stops being something the learner is held to. */}
      {datos.planAnterior.length > 0 ? (
        <View className="gap-2">
          <Texto estilo="rotulo">Lo que quedó de la semana pasada</Texto>
          {datos.planAnterior.map((accion) => (
            <FilaSeguimiento key={`${accion.area}:${accion.tema}`} accion={accion} />
          ))}
        </View>
      ) : null}

      {/* The window. Strengths per topic live here and nowhere else:
          `temasDebiles` only returns what goes badly, so before this
          a strength could only ever be «vas bien en Matemáticas». */}
      {datos.semana7dias && datos.semana7dias.fuertes.length > 0 ? (
        <View className="gap-2">
          <Texto estilo="rotulo">Lo que te salió bien</Texto>
          {datos.semana7dias.fuertes.map((t) => (
            <FilaTemaSemana key={`${t.area}:${t.tema}`} tema={t} tono="ganado" />
          ))}
        </View>
      ) : null}

      {/* Slow is its own section because it is its own problem: a
          topic answered right but at triple the learner's own pace is
          one they have not made automatic yet. An accuracy percentage
          cannot show it. */}
      {datos.semana7dias && datos.semana7dias.lentos.length > 0 ? (
        <View className="gap-2">
          <Texto estilo="rotulo">Donde te demoras</Texto>
          {datos.semana7dias.lentos.map((t) => (
            <FilaTemaSemana key={`${t.area}:${t.tema}`} tema={t} tono="fallo" />
          ))}
        </View>
      ) : null}

      {datos.temasDebiles.length > 0 ? (
        <View className="gap-2">
          <Texto estilo="rotulo">Lo que te viene costando</Texto>
          {/* Three at most. The server ranks five; a list of five
              weaknesses on the screen that is supposed to help reads
              as a list of five accusations. */}
          {datos.temasDebiles.slice(0, 3).map((t) => (
            <FilaTema key={`${t.area}:${t.tema}`} tema={t} />
          ))}
        </View>
      ) : null}

      {informe.plan.length > 0 ? (
        <View className="gap-2">
          <Texto estilo="rotulo">Esta semana</Texto>
          {informe.plan.map((accion) => (
            <FilaDelPlan key={`${accion.area}:${accion.tema}`} accion={accion} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

/**
 * The week's calls: how much, the rung, the mistakes, the questions.
 *
 * Every sentence comes from `model/voz.ts`. Trends and the questions
 * come from the learner file as it stands, so they sit under their
 * own heading and never read as «this week».
 */
function SeccionVoz({ voz }: { voz: VozDelInforme }) {
  const peajes = lineaDePeajes(voz);
  const suaves = lineaDeSuaves(voz);
  const errores = lineaDeErrores(voz);
  const comparacion = comparacionDeErrores(voz);
  const preguntas = lineaDePreguntasDelNivel(voz);
  const escalon = lineasDeEscalon(voz);

  return (
    <View className="gap-2">
      <Texto estilo="rotulo">Tus llamadas</Texto>
      <Tarjeta variante="plana" className="gap-2">
        <Texto estilo="cuerpo" style={{ fontFamily: 'Inter_600SemiBold' }}>
          {lineaDeVoz(voz)}
        </Texto>
        {peajes ? <Texto estilo="apoyo">{peajes}</Texto> : null}
        {escalon.map((linea) => (
          <Texto key={linea} estilo="apoyo">
            {linea}
          </Texto>
        ))}
        {suaves ? <Texto estilo="apoyo">{suaves}</Texto> : null}
        {errores ? (
          <View className="flex-row flex-wrap items-center gap-2">
            {comparacion === 'menos' ? <Chip tono="ganado">Menos errores</Chip> : null}
            {comparacion === 'mas' ? <Chip tono="fallo">Más errores</Chip> : null}
            <Texto estilo="apoyo" className="flex-1">
              {errores}
            </Texto>
          </View>
        ) : null}
      </Tarjeta>

      {voz.categorias.length > 0 ? (
        <View className="gap-2">
          <Texto estilo="rotulo">Lo que más se te escapó al hablar</Texto>
          {voz.categorias.map((c) => (
            <Tarjeta key={c.categoria} variante="plana" className="gap-1">
              <Texto estilo="cuerpo" style={{ fontFamily: 'Inter_600SemiBold' }}>
                {c.nombre}
              </Texto>
              <Texto estilo="apoyo">{lineaDeCategoria(c)}</Texto>
            </Tarjeta>
          ))}
        </View>
      ) : null}

      {voz.tendencias.length > 0 || preguntas ? (
        <View className="gap-2">
          <Texto estilo="rotulo">Cómo vienes, no solo esta semana</Texto>
          <Tarjeta variante="plana" className="gap-2">
            {voz.tendencias.map((t) => (
              <View key={t.categoria} className="flex-row items-center justify-between gap-3">
                <Texto estilo="cuerpo" className="flex-1">
                  {t.nombre}
                </Texto>
                <Chip tono={t.estado === 'mejorando' ? 'ganado' : t.estado === 'empeorando' ? 'fallo' : 'neutro'}>
                  {TENDENCIA[t.estado]}
                </Chip>
              </View>
            ))}
            {preguntas ? <Texto estilo="apoyo">{preguntas}</Texto> : null}
          </Tarjeta>
        </View>
      ) : null}
    </View>
  );
}

/**
 * One weak topic, with what kind of mistake it is.
 *
 * The mistake type is the useful half. «Fallas ángulos» tells a
 * learner something they already suspected; «fallas ángulos porque te
 * equivocas en las cuentas, no porque no entiendas» tells them what
 * to do differently, and those two are fixed in opposite ways.
 */
function FilaTema({ tema }: { tema: TemaDebil }) {
  const explicacion = tema.errorTipico ? ERROR_LEGIBLE[tema.errorTipico] : null;

  return (
    <Tarjeta variante="plana" className="gap-1">
      <View className="flex-row items-baseline justify-between gap-3">
        <Texto estilo="cuerpo" style={{ fontFamily: 'Inter_600SemiBold' }}>
          {tema.tema.replace(/-/g, ' ')}
        </Texto>
        <Texto estilo="apoyo">{tema.aciertoPorcentaje}%</Texto>
      </View>
      <Texto estilo="apoyo">
        {NOMBRE_AREA[tema.area]} · {tema.respondidas} respondidas
        {explicacion ? ` · ${explicacion}` : ''}
      </Texto>
    </Tarjeta>
  );
}

/**
 * One action of the plan.
 *
 * It used to end in a «Practicar» button that opened a timed round on
 * exactly this topic. That mode is gone, and a button whose destination
 * no longer exists is worse than none: the action is read here, and
 * practised from Entrenar.
 */
function FilaDelPlan({ accion }: { accion: AccionDelPlan }) {
  return (
    <Tarjeta className="gap-1">
      <Texto estilo="cuerpo" style={{ fontFamily: 'Inter_600SemiBold' }}>
        {accion.titulo}
      </Texto>
      <Texto estilo="apoyo">{accion.detalle}</Texto>
    </Tarjeta>
  );
}

/**
 * One topic as it went this week, with its pace.
 *
 * The seconds are the figure that was being thrown away:
 * `Answer.tiempoMs` is written on every answer and was read by
 * nobody, so every «seconds per question» in the product came from
 * dividing a session's duration by its question count — which counts
 * reading, pauses and the phone face down on a desk. This is the
 * median of the real per-answer times on this topic.
 */
function FilaTemaSemana({
  tema,
  tono,
}: {
  tema: TemaDeLaSemana;
  tono: 'ganado' | 'fallo';
}) {
  return (
    <Tarjeta variante="plana" className="gap-1">
      <View className="flex-row items-baseline justify-between gap-3">
        <Texto estilo="cuerpo" style={{ fontFamily: 'Inter_600SemiBold' }}>
          {tema.tema.replace(/-/g, ' ')}
        </Texto>
        <Chip tono={tono}>{tema.aciertoPorcentaje}%</Chip>
      </View>
      <Texto estilo="apoyo">
        {NOMBRE_AREA[tema.area]} · {tema.respondidas} esta semana
        {tema.segundosMediana !== null ? ` · ${tema.segundosMediana}s cada una` : ''}
      </Texto>
    </Tarjeta>
  );
}

/**
 * One action from last week's plan, and what became of it.
 *
 * Three states, said plainly. «No lo tocaste» is the one worth
 * showing rather than hiding: dropping it would pretend the action
 * never existed, and the learner knows it did.
 */
function FilaSeguimiento({ accion }: { accion: SeguimientoDelPlan }) {
  const texto = accion.sinTocar
    ? 'No lo practicaste esta semana.'
    : accion.aciertoPorcentaje === null
      ? `Lo tocaste ${accion.respondidas} ${accion.respondidas === 1 ? 'vez' : 'veces'}: muy poco para medir.`
      : `${accion.respondidas} preguntas, ${accion.aciertoPorcentaje}% de acierto.`;

  return (
    <Tarjeta variante="plana" className="gap-1">
      <View className="flex-row items-baseline justify-between gap-3">
        <Texto estilo="cuerpo" style={{ fontFamily: 'Inter_600SemiBold' }}>
          {accion.titulo}
        </Texto>
        {accion.sinTocar ? (
          <Chip tono="neutro">pendiente</Chip>
        ) : accion.aciertoPorcentaje !== null ? (
          <Chip tono={accion.aciertoPorcentaje >= 70 ? 'ganado' : 'fallo'}>
            {accion.aciertoPorcentaje}%
          </Chip>
        ) : null}
      </View>
      <Texto estilo="apoyo">{texto}</Texto>
    </Tarjeta>
  );
}

/**
 * What the screen says before there is a report.
 *
 * Named rather than silent. A learner who has answered a handful of
 * questions and sees nothing where a report goes assumes it is
 * broken; one who is told it needs a couple of topics' worth of
 * practice knows what to do about it.
 *
 * The threshold is the server's: two calls in the week, or two weak
 * question topics (`temasDebiles` will not name one with fewer than
 * four answers).
 */
function SinInforme() {
  return (
    <View className="gap-3">
      <Texto estilo="rotulo">Cómo vas</Texto>
      <Tarjeta variante="plana" className="gap-1">
        <Texto estilo="cuerpo">Todavía no hay suficiente para escribirte un informe.</Texto>
        <Texto estilo="apoyo">
          Con dos llamadas en una semana ya hay informe el lunes siguiente: cuánto
          hablaste, tu escalón y lo que más se te escapa.
        </Texto>
      </Tarjeta>
    </View>
  );
}
