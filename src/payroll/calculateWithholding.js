import {
    PORCENTAJE_AFC,
    PORCENTAJE_DEPENDIENTES,
    PORCENTAJE_VOLUNTARIO_OBLIGATORIO,
    RETENCION_REFORMA,
    RETENCION_VIGENTE,
    SMLMV_2027,
    TOPE_AFC_ANUAL_UVT,
    TOPE_CANASTA_PAGO_UVT,
    TOPE_CANASTA_SALARIO_UVT,
    TOPE_CESANTIAS_PROMEDIO_UVT,
    TOPE_DEPENDIENTES_UVT,
    TOPE_PREPAGADA_UVT,
    TOPE_VIVIENDA_UVT,
    TOPE_VOLUNTARIO_OBLIGATORIO_ANUAL_UVT
} from './params2027';
import { tarifaFondoSolidaridad, tarifaSaludReforma } from './calculatePayroll';

function roundPeso(value) {
    return Math.round(value);
}

function money(value) {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function capOrDefault(value, fallback) {
    if (value == null || value === '') {
        return fallback;
    }
    const parsed = Number(value);
    return Number.isFinite(parsed) ? Math.max(parsed, 0) : fallback;
}

function cappedBenefit(activo, solicitado, tope) {
    if (!activo) {
        return { solicitado: 0, tope: roundPeso(tope), aplicado: 0, exceso: 0 };
    }
    const pedido = money(solicitado);
    const limite = Math.max(tope, 0);
    const aplicado = Math.min(pedido, limite);
    return {
        solicitado: roundPeso(pedido),
        tope: roundPeso(limite),
        aplicado: roundPeso(aplicado),
        exceso: roundPeso(Math.max(pedido - aplicado, 0))
    };
}

function tablaDe(escenario) {
    return escenario === 'reforma' ? RETENCION_REFORMA : RETENCION_VIGENTE;
}

function retencionProcedimiento1(baseGravable, tabla) {
    const baseUvt = tabla.uvt > 0 ? baseGravable / tabla.uvt : 0;
    const tramo = tabla.tramos.find((item) => baseUvt <= item.hastaUvt) || tabla.tramos[tabla.tramos.length - 1];
    const retencionUvt = tramo.tarifa === 0
        ? 0
        : (baseUvt - tramo.restaUvt) * tramo.tarifa + tramo.sumaUvt;
    return {
        baseUvt,
        retencion: roundPeso(retencionUvt * tabla.uvt)
    };
}

function aportesObligatorios(ingresos, escenario, mes, input) {
    if (input.aportesManuales) {
        return {
            salud: roundPeso(money(input.salud)),
            pension: roundPeso(money(input.pension)),
            fondoSolidaridad: roundPeso(money(input.fondoSolidaridad)),
            porcentajeSalud: null,
            porcentajeFsp: null
        };
    }

    const ibc = Math.min(Math.max(ingresos, ingresos > 0 ? SMLMV_2027 : 0), SMLMV_2027 * 25);
    const porcentajeSalud = escenario === 'reforma' ? tarifaSaludReforma(ibc) : 0.04;
    const porcentajeFsp = tarifaFondoSolidaridad(ibc, mes);
    return {
        salud: roundPeso(ibc * porcentajeSalud),
        pension: roundPeso(ibc * 0.04),
        fondoSolidaridad: roundPeso(ibc * porcentajeFsp),
        porcentajeSalud,
        porcentajeFsp
    };
}

export function calculateWithholding(input, escenario) {
    const tabla = tablaDe(escenario);
    const uvt = tabla.uvt;
    const mes = Math.min(Math.max(parseInt(input.mes, 10) || 1, 1), 12);
    const ingresos = money(input.ingresos);
    const procedimiento = input.procedimiento === '2' ? '2' : '1';
    const porcentajeProcedimiento2 = Math.max(Number(input.porcentajeProcedimiento2) || 0, 0) / 100;

    const topeCanastaSalario = TOPE_CANASTA_SALARIO_UVT * uvt;
    const topeCanastaPago = TOPE_CANASTA_PAGO_UVT * uvt;
    const canastaAplica = Boolean(input.canastaActiva) && ingresos <= topeCanastaSalario;
    const canasta = cappedBenefit(canastaAplica, input.canasta, topeCanastaPago);
    if (input.canastaActiva && !canastaAplica) {
        canasta.solicitado = roundPeso(money(input.canasta));
        canasta.exceso = canasta.solicitado;
        canasta.motivo = 'El salario supera 310 UVT, así que la canasta queda gravada.';
    }

    const promedioCesantias = money(input.promedioCesantias) || ingresos;
    const topeCesantias = TOPE_CESANTIAS_PROMEDIO_UVT * uvt;
    const cesantiasAplican = Boolean(input.cesantiasActivas) && promedioCesantias <= topeCesantias;
    const cesantias = cappedBenefit(cesantiasAplican, input.cesantias, money(input.cesantias));
    if (input.cesantiasActivas && !cesantiasAplican) {
        cesantias.solicitado = roundPeso(money(input.cesantias));
        cesantias.aplicado = 0;
        cesantias.exceso = cesantias.solicitado;
        cesantias.motivo = 'El promedio de los últimos 6 meses supera 350 UVT.';
    }

    const ingresosBrutos = Math.max(ingresos - canasta.aplicado - cesantias.aplicado, 0);
    const aportes = aportesObligatorios(ingresos, escenario, mes, input);
    const voluntarioObligatorio = cappedBenefit(
        Boolean(input.voluntarioObligatorioActivo),
        input.voluntarioObligatorio,
        Math.min(
            ingresos * PORCENTAJE_VOLUNTARIO_OBLIGATORIO,
            capOrDefault(
                input.voluntarioTopeRestante,
                (TOPE_VOLUNTARIO_OBLIGATORIO_ANUAL_UVT * uvt) / 12
            )
        )
    );

    const rentaLiquida = Math.max(
        ingresosBrutos - aportes.salud - aportes.pension - aportes.fondoSolidaridad - voluntarioObligatorio.aplicado,
        0
    );

    const prepagada = cappedBenefit(
        Boolean(input.prepagadaActiva),
        input.prepagada,
        TOPE_PREPAGADA_UVT * uvt
    );
    const dependientes = cappedBenefit(
        Boolean(input.dependientesActivos),
        input.dependientes == null || input.dependientes === ''
            ? Math.min(ingresosBrutos * PORCENTAJE_DEPENDIENTES, TOPE_DEPENDIENTES_UVT * uvt)
            : input.dependientes,
        Math.min(ingresosBrutos * PORCENTAJE_DEPENDIENTES, TOPE_DEPENDIENTES_UVT * uvt)
    );
    const vivienda = cappedBenefit(
        Boolean(input.viviendaActiva),
        input.vivienda,
        TOPE_VIVIENDA_UVT * uvt
    );
    const afc = cappedBenefit(
        Boolean(input.afcActivo),
        input.afc,
        Math.min(
            ingresosBrutos * PORCENTAJE_AFC,
            capOrDefault(input.afcTopeRestante, (TOPE_AFC_ANUAL_UVT * uvt) / 12)
        )
    );

    const totalDeducciones = prepagada.aplicado + dependientes.aplicado + vivienda.aplicado + afc.aplicado;
    const baseNeta = Math.max(rentaLiquida - totalDeducciones, 0);
    const rentaExentaBruta = baseNeta * 0.25;
    const topeRentaExenta = capOrDefault(
        input.rentaExentaTopeRestante,
        (tabla.topeRentaExentaAnualUvt * uvt) / 12
    );
    const rentaExenta = Math.min(rentaExentaBruta, topeRentaExenta);
    const totalBeneficios = totalDeducciones + rentaExenta;
    const topeGlobal = Math.min(
        rentaLiquida * 0.4,
        capOrDefault(input.globalTopeRestante, (tabla.topeGlobalAnualUvt * uvt) / 12)
    );
    const beneficiosAplicados = Math.min(totalBeneficios, topeGlobal);
    const baseGravable = Math.max(rentaLiquida - beneficiosAplicados, 0);

    const procedimiento1 = retencionProcedimiento1(baseGravable, tabla);
    const retencion = procedimiento === '2'
        ? roundPeso(baseGravable * porcentajeProcedimiento2)
        : procedimiento1.retencion;

    return {
        escenario,
        procedimiento,
        uvt,
        ingresos: roundPeso(ingresos),
        canasta,
        cesantias,
        ingresosBrutos: roundPeso(ingresosBrutos),
        aportes,
        voluntarioObligatorio,
        rentaLiquida: roundPeso(rentaLiquida),
        prepagada,
        dependientes,
        vivienda,
        afc,
        totalDeducciones: roundPeso(totalDeducciones),
        baseNeta: roundPeso(baseNeta),
        rentaExenta: roundPeso(rentaExenta),
        topeRentaExenta: roundPeso(topeRentaExenta),
        totalBeneficios: roundPeso(totalBeneficios),
        topeGlobal: roundPeso(topeGlobal),
        beneficiosAplicados: roundPeso(beneficiosAplicados),
        beneficiosRecortados: roundPeso(Math.max(totalBeneficios - beneficiosAplicados, 0)),
        baseGravable: roundPeso(baseGravable),
        baseUvt: procedimiento1.baseUvt,
        porcentajeProcedimiento2: porcentajeProcedimiento2 * 100,
        retencion,
        retencionProcedimiento1: procedimiento1.retencion
    };
}

export function calculateWithholdingBoth(input) {
    return {
        vigente: calculateWithholding(input, 'vigente'),
        reforma: calculateWithholding(input, 'reforma')
    };
}

export function calculateAnnualWithholding(input, escenario) {
    const tabla = tablaDe(escenario);
    const uvt = tabla.uvt;
    const topeGlobalAnual = roundPeso(tabla.topeGlobalAnualUvt * uvt);
    const topeRentaExentaAnual = roundPeso(tabla.topeRentaExentaAnualUvt * uvt);
    const topeAfcAnual = roundPeso(TOPE_AFC_ANUAL_UVT * uvt);
    const topeVoluntarioAnual = roundPeso(TOPE_VOLUNTARIO_OBLIGATORIO_ANUAL_UVT * uvt);

    let afcUsado = 0;
    let rentaExentaUsada = 0;
    let globalUsado = 0;
    let voluntarioUsado = 0;
    let mesTopeGlobal = null;
    let mesTopeAfc = null;
    const meses = [];

    for (let mes = 1; mes <= 12; mes += 1) {
        const result = calculateWithholding({
            ...input,
            mes,
            cesantiasActivas: false,
            cesantias: 0,
            afcTopeRestante: Math.max(topeAfcAnual - afcUsado, 0),
            rentaExentaTopeRestante: Math.max(topeRentaExentaAnual - rentaExentaUsada, 0),
            globalTopeRestante: Math.max(topeGlobalAnual - globalUsado, 0),
            voluntarioTopeRestante: Math.max(topeVoluntarioAnual - voluntarioUsado, 0)
        }, escenario);

        const globalAntes = globalUsado;
        afcUsado += result.afc.aplicado;
        rentaExentaUsada += result.rentaExenta;
        globalUsado += result.beneficiosAplicados;
        voluntarioUsado += result.voluntarioObligatorio.aplicado;

        const cupoRestante = Math.max(topeGlobalAnual - globalUsado, 0);
        const recortePorTopeAnual = result.beneficiosRecortados > 0
            && globalAntes < topeGlobalAnual
            && (topeGlobalAnual - globalAntes) < result.totalBeneficios
            && (topeGlobalAnual - globalAntes) <= result.rentaLiquida * 0.4;

        if (mesTopeGlobal == null && (cupoRestante <= 0 || recortePorTopeAnual)) {
            mesTopeGlobal = mes;
        }
        if (mesTopeAfc == null && input.afcActivo && afcUsado >= topeAfcAnual) {
            mesTopeAfc = mes;
        }

        meses.push({
            mes,
            ingresosBrutos: result.ingresosBrutos,
            afc: result.afc.aplicado,
            rentaExenta: result.rentaExenta,
            totalBeneficios: result.totalBeneficios,
            beneficiosAplicados: result.beneficiosAplicados,
            beneficiosRecortados: result.beneficiosRecortados,
            acumuladoGlobal: roundPeso(globalUsado),
            cupoRestante: roundPeso(cupoRestante),
            acumuladoAfc: roundPeso(afcUsado),
            cupoAfcRestante: roundPeso(Math.max(topeAfcAnual - afcUsado, 0)),
            retencion: result.retencion,
            recortePorTopeAnual,
            detalle: result
        });
    }

    const primerMes = meses[0];
    const mesCambio = meses.find((item) => item.retencion > primerMes.retencion) || null;

    return {
        escenario,
        uvt,
        topeGlobalAnual,
        topeGlobalUvt: tabla.topeGlobalAnualUvt,
        topeRentaExentaAnual,
        topeAfcAnual,
        afcAnualSolicitado: roundPeso(input.afcActivo ? money(input.afc) * 12 : 0),
        globalUsado: roundPeso(globalUsado),
        cupoRestante: roundPeso(Math.max(topeGlobalAnual - globalUsado, 0)),
        afcUsado: roundPeso(afcUsado),
        mesTopeGlobal,
        mesTopeAfc,
        mesCambioRetencion: mesCambio ? mesCambio.mes : null,
        meses
    };
}

export function calculateAnnualWithholdingBoth(input) {
    return {
        vigente: calculateAnnualWithholding(input, 'vigente'),
        reforma: calculateAnnualWithholding(input, 'reforma')
    };
}

export function ingresoDesdeRetencion(input, escenario) {
    const sinBeneficios = {
        ...input,
        prepagadaActiva: false,
        dependientesActivos: false,
        viviendaActiva: false,
        afcActivo: false,
        canastaActiva: false,
        cesantiasActivas: false,
        voluntarioObligatorioActivo: false
    };

    let low = 0;
    let high = 80000000;
    for (let i = 0; i < 40; i += 1) {
        const mid = (low + high) / 2;
        const retencion = calculateWithholding({ ...sinBeneficios, ingresos: mid }, escenario).retencion;
        if (retencion > 0) {
            high = mid;
        } else {
            low = mid;
        }
    }
    return roundPeso(high);
}
