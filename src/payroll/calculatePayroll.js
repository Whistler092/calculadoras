import {
    ARL_POR_CLASE,
    AUXILIO_TRANSPORTE_2027,
    FACTOR_IBC_INTEGRAL,
    RETENCION_REFORMA,
    RETENCION_VIGENTE,
    SALARIO_INTEGRAL_MINIMO_SMLMV,
    SMLMV_2027,
    TABLA_FSP_LEY_100,
    TABLA_FSP_LEY_2381,
    TARIFA_CAJA,
    TARIFA_ICBF,
    TARIFA_MARGINAL_ICBF_REFORMA,
    TARIFA_MARGINAL_SALUD_REFORMA,
    TARIFA_MARGINAL_SENA_REFORMA,
    TARIFA_PENSION_EMPLEADOR,
    TARIFA_PENSION_TRABAJADOR,
    TARIFA_SALUD_EMPLEADOR,
    TARIFA_SALUD_TRABAJADOR_VIGENTE,
    TARIFA_SENA,
    TARIFAS_SALUD_REFORMA,
    TOPE_AUXILIO_SMLMV,
    TOPE_EXONERACION_REFORMA_SMLMV,
    TOPE_EXONERACION_VIGENTE_SMLMV,
    TOPE_IBC_SMLMV
} from './params2027';

function roundPeso(value) {
    return Math.round(value);
}

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

function smlmvAmount(multiplo) {
    return SMLMV_2027 * multiplo;
}

export function tarifaSaludReforma(ibcMensual) {
    const ibcEnSmlmv = ibcMensual / SMLMV_2027;
    const tramo = TARIFAS_SALUD_REFORMA.find((item) => ibcEnSmlmv <= item.hastaSmlmv);
    return tramo ? tramo.tarifa : TARIFAS_SALUD_REFORMA[TARIFAS_SALUD_REFORMA.length - 1].tarifa;
}

export function tarifaFondoSolidaridad(ibcMensual, mes) {
    const ibcEnSmlmv = ibcMensual / SMLMV_2027;
    if (ibcEnSmlmv < 4) {
        return 0;
    }

    const tabla = mes >= 4 ? TABLA_FSP_LEY_2381 : TABLA_FSP_LEY_100;
    const tramo = tabla.find((item) => {
        const cumpleDesde = item.desdeExclusivo
            ? ibcEnSmlmv > item.desdeSmlmv
            : ibcEnSmlmv >= item.desdeSmlmv;
        const cumpleHasta = item.incluyeHasta
            ? ibcEnSmlmv <= item.hastaSmlmv
            : ibcEnSmlmv < item.hastaSmlmv;
        return cumpleDesde && cumpleHasta;
    });

    return tramo ? tramo.tarifa : 0;
}

export function calcularRetencion(ingresoLaboral, aportesObligatorios, tabla) {
    const ingresoDepurado = Math.max(ingresoLaboral - aportesObligatorios, 0);
    const rentaExentaBruta = ingresoDepurado * 0.25;
    const topeRentaExentaMensual = (tabla.topeRentaExentaAnualUvt * tabla.uvt) / 12;
    const topeGlobalMensual = Math.min(
        ingresoDepurado * 0.4,
        (tabla.topeGlobalAnualUvt * tabla.uvt) / 12
    );
    const rentaExenta = Math.min(rentaExentaBruta, topeRentaExentaMensual, topeGlobalMensual);
    const baseGravable = Math.max(ingresoDepurado - rentaExenta, 0);
    const baseUvt = baseGravable / tabla.uvt;
    const tramo = tabla.tramos.find((item) => baseUvt <= item.hastaUvt) || tabla.tramos[tabla.tramos.length - 1];
    const retencionUvt = tramo.tarifa === 0
        ? 0
        : (baseUvt - tramo.restaUvt) * tramo.tarifa + tramo.sumaUvt;

    return {
        ingresoDepurado: roundPeso(ingresoDepurado),
        rentaExenta: roundPeso(rentaExenta),
        baseGravable: roundPeso(baseGravable),
        baseUvt,
        retencion: roundPeso(retencionUvt * tabla.uvt),
        uvt: tabla.uvt
    };
}

function aportesEmpleadorSaludSenaIcbf({
    escenario,
    ibc,
    ibcMensual,
    salarioMensual,
    dias,
    exonerado1141
}) {
    if (!exonerado1141) {
        return {
            salud: roundPeso(ibc * TARIFA_SALUD_EMPLEADOR),
            sena: roundPeso(ibc * TARIFA_SENA),
            icbf: roundPeso(ibc * TARIFA_ICBF),
            baseGravada: ibc,
            esquema: 'tarifas plenas'
        };
    }

    if (escenario === 'vigente') {
        if (salarioMensual < smlmvAmount(TOPE_EXONERACION_VIGENTE_SMLMV)) {
            return {
                salud: 0,
                sena: 0,
                icbf: 0,
                baseGravada: 0,
                esquema: 'exonerado art. 114-1'
            };
        }

        return {
            salud: roundPeso(ibc * TARIFA_SALUD_EMPLEADOR),
            sena: roundPeso(ibc * TARIFA_SENA),
            icbf: roundPeso(ibc * TARIFA_ICBF),
            baseGravada: ibc,
            esquema: 'tarifas plenas'
        };
    }

    const topeMensual = smlmvAmount(TOPE_EXONERACION_REFORMA_SMLMV);
    if (ibcMensual <= topeMensual) {
        return {
            salud: 0,
            sena: 0,
            icbf: 0,
            baseGravada: 0,
            esquema: 'exonerado hasta 3 SMLMV'
        };
    }

    const exceso = Math.max(ibc - topeMensual * (dias / 30), 0);
    return {
        salud: roundPeso(exceso * TARIFA_MARGINAL_SALUD_REFORMA),
        sena: roundPeso(exceso * TARIFA_MARGINAL_SENA_REFORMA),
        icbf: roundPeso(exceso * TARIFA_MARGINAL_ICBF_REFORMA),
        baseGravada: roundPeso(exceso),
        esquema: 'tarifa marginal sobre el exceso de 3 SMLMV'
    };
}

export function calculatePayroll(input, escenario) {
    const salarioMensual = Number(input.salario) || 0;
    const dias = clamp(parseInt(input.dias, 10) || 0, 0, 30);
    const tipoSalario = input.tipoSalario === 'integral' ? 'integral' : 'ordinario';
    const exonerado1141 = Boolean(input.exonerado1141);
    const claseRiesgo = ARL_POR_CLASE[input.claseRiesgo] ? Number(input.claseRiesgo) : 1;
    const mes = clamp(parseInt(input.mes, 10) || 1, 1, 12);
    const esIntegral = tipoSalario === 'integral';
    const factorDias = dias / 30;
    const advertencias = [];

    if (salarioMensual <= 0) {
        advertencias.push('Ingrese un salario mayor que cero.');
    }
    if (dias < 1) {
        advertencias.push('Los días liquidados deben estar entre 1 y 30.');
    }
    if (!esIntegral && salarioMensual > 0 && salarioMensual < SMLMV_2027) {
        advertencias.push('El salario ordinario es inferior al mínimo de 2027. El IBC se liquida sobre el mínimo proporcional.');
    }
    if (esIntegral && salarioMensual > 0 && salarioMensual < smlmvAmount(SALARIO_INTEGRAL_MINIMO_SMLMV)) {
        advertencias.push('El salario integral no puede ser inferior a 13 SMLMV ($25.060.698).');
    }

    const basico = roundPeso(salarioMensual * factorDias);
    const aplicaAuxilio = !esIntegral && salarioMensual > 0 && salarioMensual <= smlmvAmount(TOPE_AUXILIO_SMLMV);
    const auxilio = aplicaAuxilio ? roundPeso(AUXILIO_TRANSPORTE_2027 * factorDias) : 0;
    const devengadoTotal = basico + auxilio;

    const ibcMensualSinTope = esIntegral
        ? salarioMensual * FACTOR_IBC_INTEGRAL
        : Math.max(salarioMensual, salarioMensual > 0 ? SMLMV_2027 : 0);
    const ibcMensual = salarioMensual > 0
        ? clamp(ibcMensualSinTope, SMLMV_2027, smlmvAmount(TOPE_IBC_SMLMV))
        : 0;
    const ibc = roundPeso(ibcMensual * factorDias);

    const tarifaSalud = escenario === 'reforma'
        ? tarifaSaludReforma(ibcMensual)
        : TARIFA_SALUD_TRABAJADOR_VIGENTE;
    const tarifaFsp = tarifaFondoSolidaridad(ibcMensual, mes);
    const saludTrabajador = roundPeso(ibc * tarifaSalud);
    const pensionTrabajador = roundPeso(ibc * TARIFA_PENSION_TRABAJADOR);
    const fondoSolidaridad = roundPeso(ibc * tarifaFsp);
    const tablaRetencion = escenario === 'reforma' ? RETENCION_REFORMA : RETENCION_VIGENTE;
    const retencionDetalle = calcularRetencion(
        basico,
        saludTrabajador + pensionTrabajador + fondoSolidaridad,
        tablaRetencion
    );
    const totalDeducciones = saludTrabajador + pensionTrabajador + fondoSolidaridad + retencionDetalle.retencion;
    const netoPagado = devengadoTotal - totalDeducciones;

    const parafiscales = aportesEmpleadorSaludSenaIcbf({
        escenario,
        ibc,
        ibcMensual,
        salarioMensual,
        dias,
        exonerado1141
    });
    const pensionEmpleador = roundPeso(ibc * TARIFA_PENSION_EMPLEADOR);
    const arl = roundPeso(ibc * ARL_POR_CLASE[claseRiesgo]);
    const caja = roundPeso(ibc * TARIFA_CAJA);
    const totalAportesEmpleador = parafiscales.salud + pensionEmpleador + arl + caja + parafiscales.sena + parafiscales.icbf;

    const auxilioMensual = aplicaAuxilio ? AUXILIO_TRANSPORTE_2027 : 0;
    const basePrestacionalMensual = esIntegral ? 0 : salarioMensual + auxilioMensual;
    const baseVacacionesMensual = esIntegral
        ? salarioMensual * FACTOR_IBC_INTEGRAL
        : salarioMensual;
    const prima = esIntegral ? 0 : roundPeso(basePrestacionalMensual * dias / 360);
    const cesantias = esIntegral ? 0 : roundPeso(basePrestacionalMensual * dias / 360);
    const interesesCesantias = esIntegral ? 0 : roundPeso(basePrestacionalMensual * 0.12 * dias / 360);
    const vacaciones = roundPeso(baseVacacionesMensual * dias / 720);
    const totalProvisiones = prima + cesantias + interesesCesantias + vacaciones;
    const dotacionAplica = !esIntegral && salarioMensual > 0 && salarioMensual <= smlmvAmount(TOPE_AUXILIO_SMLMV);

    return {
        escenario,
        advertencias,
        salarioMensual,
        dias,
        tipoSalario,
        mes,
        claseRiesgo,
        exonerado1141,
        ibc,
        ibcMensual: roundPeso(ibcMensual),
        devengado: {
            basico,
            auxilio,
            total: devengadoTotal
        },
        deducciones: {
            salud: saludTrabajador,
            porcentajeSalud: tarifaSalud,
            pension: pensionTrabajador,
            fondoSolidaridad,
            porcentajeFsp: tarifaFsp,
            retencion: retencionDetalle.retencion,
            retencionDetalle,
            total: totalDeducciones
        },
        netoPagado,
        aportesEmpleador: {
            salud: parafiscales.salud,
            pension: pensionEmpleador,
            arl,
            caja,
            sena: parafiscales.sena,
            icbf: parafiscales.icbf,
            esquemaParafiscal: parafiscales.esquema,
            baseParafiscal: parafiscales.baseGravada,
            total: totalAportesEmpleador
        },
        provisiones: {
            prima,
            cesantias,
            interesesCesantias,
            vacaciones,
            total: totalProvisiones
        },
        dotacionAplica,
        costoEmpleador: devengadoTotal + totalAportesEmpleador + totalProvisiones
    };
}

export function calculateBothScenarios(input) {
    return {
        vigente: calculatePayroll(input, 'vigente'),
        reforma: calculatePayroll(input, 'reforma')
    };
}
