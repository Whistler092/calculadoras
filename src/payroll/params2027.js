/**
 * Parámetros de nómina para 2027.
 * Corte: 22 de diciembre de 2026.
 *
 * Pendientes de acto definitivo:
 * - Salario mínimo y auxilio de transporte: acuerdo de la Comisión de
 *   Concertación del 15 de diciembre de 2026. Decreto aún no publicado.
 * - UVT 2027: proyecto de resolución DIAN del 25 de noviembre de 2026.
 * - Ley de Rescate Económico: texto conciliado aprobado el 21 de diciembre
 *   de 2026. Falta sanción presidencial y publicación en el Diario Oficial.
 */

export const SMLMV_2027 = 1927746;
export const AUXILIO_TRANSPORTE_2027 = 294254;
export const UVT_2026 = 52374;
export const UVT_2027_PROYECTADA = 55673;

export const TOPE_AUXILIO_SMLMV = 2;
export const TOPE_EXONERACION_VIGENTE_SMLMV = 10;
export const TOPE_EXONERACION_REFORMA_SMLMV = 3;
export const TOPE_IBC_SMLMV = 25;
export const SALARIO_INTEGRAL_MINIMO_SMLMV = 13;
export const FACTOR_IBC_INTEGRAL = 0.7;

export const TARIFA_SALUD_TRABAJADOR_VIGENTE = 0.04;
export const TARIFA_PENSION_TRABAJADOR = 0.04;
export const TARIFA_PENSION_EMPLEADOR = 0.12;
export const TARIFA_SALUD_EMPLEADOR = 0.085;
export const TARIFA_CAJA = 0.04;
export const TARIFA_SENA = 0.02;
export const TARIFA_ICBF = 0.03;

export const TARIFA_MARGINAL_SALUD_REFORMA = 0.15;
export const TARIFA_MARGINAL_ICBF_REFORMA = 0.05;
export const TARIFA_MARGINAL_SENA_REFORMA = 0.03;

export const ARL_POR_CLASE = {
    1: 0.00522,
    2: 0.01044,
    3: 0.02436,
    4: 0.0435,
    5: 0.0696
};

export const TARIFAS_SALUD_REFORMA = [
    { hastaSmlmv: 3, tarifa: 0.04 },
    { hastaSmlmv: 4, tarifa: 0.045 },
    { hastaSmlmv: 10, tarifa: 0.055 },
    { hastaSmlmv: 20, tarifa: 0.06 },
    { hastaSmlmv: 25, tarifa: 0.065 }
];

export const TABLA_FSP_LEY_100 = [
    { desdeSmlmv: 4, hastaSmlmv: 16, tarifa: 0.01 },
    { desdeSmlmv: 16, hastaSmlmv: 17, tarifa: 0.012 },
    { desdeSmlmv: 17, hastaSmlmv: 18, tarifa: 0.014 },
    { desdeSmlmv: 18, hastaSmlmv: 19, tarifa: 0.016 },
    { desdeSmlmv: 19, hastaSmlmv: 20, tarifa: 0.018 },
    { desdeSmlmv: 20, hastaSmlmv: Infinity, tarifa: 0.02 }
];

export const TABLA_FSP_LEY_2381 = [
    { desdeSmlmv: 4, hastaSmlmv: 7, tarifa: 0.015 },
    { desdeSmlmv: 7, hastaSmlmv: 11, tarifa: 0.018 },
    { desdeSmlmv: 11, hastaSmlmv: 19, tarifa: 0.025 },
    { desdeSmlmv: 19, hastaSmlmv: 20, tarifa: 0.028, incluyeHasta: true },
    { desdeSmlmv: 20, hastaSmlmv: Infinity, tarifa: 0.03, desdeExclusivo: true }
];

export const RETENCION_VIGENTE = {
    uvt: UVT_2026,
    topeRentaExentaAnualUvt: 790,
    topeGlobalAnualUvt: 1340,
    tramos: [
        { hastaUvt: 95, tarifa: 0, restaUvt: 0, sumaUvt: 0 },
        { hastaUvt: 150, tarifa: 0.19, restaUvt: 95, sumaUvt: 0 },
        { hastaUvt: 360, tarifa: 0.28, restaUvt: 150, sumaUvt: 10 },
        { hastaUvt: 640, tarifa: 0.33, restaUvt: 360, sumaUvt: 69 },
        { hastaUvt: 945, tarifa: 0.35, restaUvt: 640, sumaUvt: 162 },
        { hastaUvt: 2300, tarifa: 0.37, restaUvt: 945, sumaUvt: 268 },
        { hastaUvt: Infinity, tarifa: 0.39, restaUvt: 2300, sumaUvt: 770 }
    ]
};

export const RETENCION_REFORMA = {
    uvt: UVT_2027_PROYECTADA,
    topeRentaExentaAnualUvt: 630,
    topeGlobalAnualUvt: 1180,
    tramos: [
        { hastaUvt: 65, tarifa: 0, restaUvt: 0, sumaUvt: 0 },
        { hastaUvt: 95, tarifa: 0.09, restaUvt: 65, sumaUvt: 0 },
        { hastaUvt: 150, tarifa: 0.19, restaUvt: 95, sumaUvt: 3 },
        { hastaUvt: 360, tarifa: 0.28, restaUvt: 150, sumaUvt: 13 },
        { hastaUvt: 640, tarifa: 0.33, restaUvt: 360, sumaUvt: 72 },
        { hastaUvt: 945, tarifa: 0.35, restaUvt: 640, sumaUvt: 164 },
        { hastaUvt: 2300, tarifa: 0.37, restaUvt: 945, sumaUvt: 271 },
        { hastaUvt: Infinity, tarifa: 0.39, restaUvt: 2300, sumaUvt: 772 }
    ]
};

export const TOPE_CANASTA_SALARIO_UVT = 310;
export const TOPE_CANASTA_PAGO_UVT = 41;
export const TOPE_CESANTIAS_PROMEDIO_UVT = 350;
export const TOPE_PREPAGADA_UVT = 16;
export const TOPE_DEPENDIENTES_UVT = 32;
export const TOPE_VIVIENDA_UVT = 100;
export const TOPE_AFC_ANUAL_UVT = 3800;
export const TOPE_VOLUNTARIO_OBLIGATORIO_ANUAL_UVT = 2500;
export const PORCENTAJE_DEPENDIENTES = 0.10;
export const PORCENTAJE_AFC = 0.30;
export const PORCENTAJE_VOLUNTARIO_OBLIGATORIO = 0.25;

export const AVISOS_RETENCION = [
    'La retención del escenario vigente usa la UVT 2026 de $52.374 y la tabla desde 95 UVT, porque la UVT 2027 y la Ley de Rescate todavía no tienen acto definitivo.',
    'El escenario de la Ley de Rescate usa la UVT proyectada de $55.673, la tabla desde 65 UVT y los topes de 630 y 1.180 UVT. Esa reforma aún no es ley.',
    'La depuración del mes elegido descuenta el cupo anual ya usado en los meses anteriores. La tabla del año muestra si se llega al tope de 1.340 UVT.',
    'En procedimiento 2 el porcentaje se ingresa; el simulador no reconstruye el promedio de los últimos 12 meses.'
];

export const AVISOS_NORMATIVOS = [
    'El salario mínimo de $1.927.746 y el auxilio de transporte de $294.254 corresponden al acuerdo del 15 de diciembre de 2026. El decreto oficial aún no estaba publicado al 22 de diciembre de 2026.',
    'La retención del escenario vigente usa la UVT 2026 de $52.374, porque la resolución de la UVT 2027 todavía no está publicada. El escenario de la reforma usa la UVT proyectada de $55.673.',
    'La Ley de Rescate Económico fue aprobada por el Congreso el 21 de diciembre de 2026 y todavía no es ley: falta la sanción presidencial y la publicación en el Diario Oficial.',
    'Desde el 1 de abril de 2027 el Fondo de Solidaridad Pensional usa la tabla de la Ley 2381 de 2024, salvo que un incidente de impacto fiscal cambie esa fecha.',
    'La retención se calcula con el procedimiento 1, sin dependientes, intereses de vivienda ni medicina prepagada.'
];
