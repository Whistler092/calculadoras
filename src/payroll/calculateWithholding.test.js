import {
    calculateAnnualWithholding,
    calculateWithholding,
    calculateWithholdingBoth,
    ingresoDesdeRetencion
} from './calculateWithholding';
import { UVT_2026 } from './params2027';

const baseInput = {
    ingresos: 10000000,
    mes: 1,
    procedimiento: '1',
    porcentajeProcedimiento2: 18.74
};

describe('calculateWithholding', () => {
    it('no retiene cuando la base depurada no supera el umbral vigente', () => {
        const result = calculateWithholding({ ...baseInput, ingresos: 4000000 }, 'vigente');
        expect(result.retencion).toBe(0);
        expect(result.baseUvt).toBeLessThanOrEqual(95);
    });

    it('retiene con procedimiento 1 cuando el ingreso supera el umbral', () => {
        const result = calculateWithholding(baseInput, 'vigente');
        expect(result.rentaLiquida).toBe(10000000 - result.aportes.salud - result.aportes.pension - result.aportes.fondoSolidaridad);
        expect(result.retencion).toBeGreaterThan(0);
        expect(result.baseGravable).toBeLessThan(result.rentaLiquida);
    });

    it('limita medicina prepagada a 16 UVT', () => {
        const result = calculateWithholding({
            ...baseInput,
            prepagadaActiva: true,
            prepagada: 2000000
        }, 'vigente');

        expect(result.prepagada.tope).toBe(Math.round(16 * UVT_2026));
        expect(result.prepagada.aplicado).toBe(Math.round(16 * UVT_2026));
        expect(result.prepagada.exceso).toBe(2000000 - Math.round(16 * UVT_2026));
    });

    it('limita dependientes al 10% del ingreso bruto y a 32 UVT', () => {
        const result = calculateWithholding({
            ...baseInput,
            dependientesActivos: true,
            dependientes: 5000000
        }, 'vigente');

        expect(result.dependientes.tope).toBe(1000000);
        expect(result.dependientes.aplicado).toBe(1000000);

        const ingresoAlto = calculateWithholding({
            ...baseInput,
            ingresos: 20000000,
            dependientesActivos: true,
            dependientes: 5000000
        }, 'vigente');
        expect(ingresoAlto.dependientes.tope).toBe(Math.round(32 * UVT_2026));
        expect(ingresoAlto.dependientes.aplicado).toBe(Math.round(32 * UVT_2026));
    });

    it('limita intereses de vivienda a 100 UVT', () => {
        const result = calculateWithholding({
            ...baseInput,
            viviendaActiva: true,
            vivienda: 9000000
        }, 'vigente');

        expect(result.vivienda.aplicado).toBe(Math.round(100 * UVT_2026));
    });

    it('recorta beneficios cuando superan el tope global del 40%', () => {
        const result = calculateWithholding({
            ...baseInput,
            ingresos: 6000000,
            viviendaActiva: true,
            vivienda: 100 * UVT_2026,
            afcActivo: true,
            afc: 6000000 * 0.3,
            prepagadaActiva: true,
            prepagada: 16 * UVT_2026,
            dependientesActivos: true
        }, 'vigente');

        expect(result.totalBeneficios).toBeGreaterThan(result.topeGlobal);
        expect(result.beneficiosAplicados).toBe(result.topeGlobal);
        expect(result.beneficiosRecortados).toBeGreaterThan(0);
    });

    it('aplica el porcentaje del procedimiento 2 sobre la base gravable', () => {
        const procedimiento1 = calculateWithholding(baseInput, 'vigente');
        const procedimiento2 = calculateWithholding({
            ...baseInput,
            procedimiento: '2',
            porcentajeProcedimiento2: 18.74
        }, 'vigente');

        expect(procedimiento2.baseGravable).toBe(procedimiento1.baseGravable);
        expect(procedimiento2.retencion).toBe(Math.round(procedimiento2.baseGravable * 0.1874));
    });

    it('rechaza la canasta cuando el salario supera 310 UVT', () => {
        const result = calculateWithholding({
            ...baseInput,
            ingresos: 310 * UVT_2026 + 1,
            canastaActiva: true,
            canasta: 500000
        }, 'vigente');

        expect(result.canasta.aplicado).toBe(0);
        expect(result.canasta.motivo).toMatch(/310 UVT/);
    });

    it('baja la retención cuando hay beneficios activos', () => {
        const sinBeneficios = calculateWithholding(baseInput, 'vigente');
        const conBeneficios = calculateWithholding({
            ...baseInput,
            dependientesActivos: true,
            viviendaActiva: true,
            vivienda: 2000000
        }, 'vigente');

        expect(conBeneficios.retencion).toBeLessThan(sinBeneficios.retencion);
    });

    it('calcula los dos escenarios y el ingreso desde el que empieza la retención', () => {
        const both = calculateWithholdingBoth(baseInput);
        const umbral = ingresoDesdeRetencion(baseInput, 'vigente');

        expect(both.vigente.uvt).toBe(52374);
        expect(both.reforma.uvt).toBe(55673);
        expect(calculateWithholding({ ...baseInput, ingresos: umbral - 20000 }, 'vigente').retencion).toBe(0);
        expect(calculateWithholding({ ...baseInput, ingresos: umbral + 20000 }, 'vigente').retencion).toBeGreaterThan(0);
    });

    it('no agota el tope de AFC con un aporte mensual de 2.200.000', () => {
        const anual = calculateAnnualWithholding({
            ...baseInput,
            ingresos: 20000000,
            afcActivo: true,
            afc: 2200000
        }, 'vigente');

        expect(anual.afcAnualSolicitado).toBe(26400000);
        expect(anual.afcUsado).toBe(26400000);
        expect(anual.mesTopeAfc).toBeNull();
        expect(anual.topeAfcAnual).toBe(Math.round(3800 * UVT_2026));
    });

    it('alcanza el tope anual de 1.340 UVT y sube la retención en un mes posterior', () => {
        const anual = calculateAnnualWithholding({
            ...baseInput,
            ingresos: 25000000,
            afcActivo: true,
            afc: 2200000,
            viviendaActiva: true,
            vivienda: 3000000,
            prepagadaActiva: true,
            prepagada: 16 * UVT_2026
        }, 'vigente');

        expect(anual.topeGlobalAnual).toBe(Math.round(1340 * UVT_2026));
        expect(anual.mesTopeGlobal).toBeGreaterThan(0);
        expect(anual.mesTopeGlobal).toBeLessThanOrEqual(12);
        expect(anual.meses[11].cupoRestante).toBe(0);
        expect(anual.meses[anual.mesTopeGlobal - 1].retencion)
            .toBeGreaterThanOrEqual(anual.meses[0].retencion);
        if (anual.mesTopeGlobal < 12) {
            expect(anual.meses[anual.mesTopeGlobal].retencion)
                .toBeGreaterThan(anual.meses[0].retencion);
        }
    });
});
