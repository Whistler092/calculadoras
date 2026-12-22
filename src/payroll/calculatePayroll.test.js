import { calculateBothScenarios, calculatePayroll } from './calculatePayroll';
import { SMLMV_2027 } from './params2027';

const baseInput = {
    dias: 30,
    tipoSalario: 'ordinario',
    exonerado1141: true,
    claseRiesgo: 1,
    mes: 1
};

describe('calculatePayroll 2027', () => {
    it('liquida el salario mínimo con auxilio proporcional y sin retención', () => {
        const result = calculatePayroll({ ...baseInput, salario: SMLMV_2027 }, 'vigente');

        expect(result.devengado.basico).toBe(1927746);
        expect(result.devengado.auxilio).toBe(294254);
        expect(result.devengado.total).toBe(2222000);
        expect(result.deducciones.salud).toBe(77110);
        expect(result.deducciones.pension).toBe(77110);
        expect(result.deducciones.fondoSolidaridad).toBe(0);
        expect(result.deducciones.retencion).toBe(0);
        expect(result.netoPagado).toBe(2067780);
        expect(result.aportesEmpleador.salud).toBe(0);
        expect(result.aportesEmpleador.sena).toBe(0);
        expect(result.aportesEmpleador.icbf).toBe(0);
        expect(result.aportesEmpleador.pension).toBe(231330);
        expect(result.aportesEmpleador.caja).toBe(77110);
        expect(result.provisiones.prima).toBe(185167);
        expect(result.provisiones.cesantias).toBe(185167);
        expect(result.provisiones.interesesCesantias).toBe(22220);
        expect(result.provisiones.vacaciones).toBe(80323);
        expect(result.dotacionAplica).toBe(true);
    });

    it('reconoce auxilio y dotación hasta 2 SMLMV y los retira por encima', () => {
        const enTope = calculatePayroll({ ...baseInput, salario: SMLMV_2027 * 2 }, 'vigente');
        const sobreTope = calculatePayroll({ ...baseInput, salario: SMLMV_2027 * 2 + 1 }, 'vigente');

        expect(enTope.devengado.auxilio).toBe(294254);
        expect(enTope.dotacionAplica).toBe(true);
        expect(sobreTope.devengado.auxilio).toBe(0);
        expect(sobreTope.dotacionAplica).toBe(false);
    });

    it('prorratea salario y auxilio cuando los días son menores a 30', () => {
        const result = calculatePayroll({ ...baseInput, salario: SMLMV_2027, dias: 15 }, 'vigente');

        expect(result.devengado.basico).toBe(963873);
        expect(result.devengado.auxilio).toBe(147127);
        expect(result.ibc).toBe(963873);
        expect(result.provisiones.prima).toBe(92583);
        expect(result.provisiones.interesesCesantias).toBe(11110);
    });

    it('en 4 SMLMV aplica Fondo de Solidaridad y diferencia los dos escenarios', () => {
        const salario = SMLMV_2027 * 4;
        const { vigente, reforma } = calculateBothScenarios({ ...baseInput, salario });

        expect(vigente.devengado.auxilio).toBe(0);
        expect(vigente.deducciones.porcentajeSalud).toBe(0.04);
        expect(vigente.deducciones.fondoSolidaridad).toBe(77110);
        expect(vigente.aportesEmpleador.salud).toBe(0);
        expect(vigente.deducciones.retencionDetalle.uvt).toBe(52374);

        expect(reforma.deducciones.porcentajeSalud).toBe(0.045);
        expect(reforma.deducciones.salud).toBe(346994);
        expect(reforma.aportesEmpleador.salud).toBe(289162);
        expect(reforma.aportesEmpleador.icbf).toBe(96387);
        expect(reforma.aportesEmpleador.sena).toBe(57832);
        expect(reforma.deducciones.retencionDetalle.uvt).toBe(55673);
        expect(reforma.deducciones.retencion).toBeGreaterThan(vigente.deducciones.retencion);
        expect(reforma.netoPagado).toBeLessThan(vigente.netoPagado);
    });

    it('en 10 SMLMV el escenario vigente cobra tarifas plenas y la reforma cobra el exceso', () => {
        const salario = SMLMV_2027 * 10;
        const vigente = calculatePayroll({ ...baseInput, salario }, 'vigente');
        const reforma = calculatePayroll({ ...baseInput, salario }, 'reforma');

        expect(vigente.aportesEmpleador.salud).toBe(Math.round(salario * 0.085));
        expect(vigente.aportesEmpleador.sena).toBe(Math.round(salario * 0.02));
        expect(vigente.aportesEmpleador.icbf).toBe(Math.round(salario * 0.03));
        expect(reforma.deducciones.porcentajeSalud).toBe(0.055);
        expect(reforma.aportesEmpleador.baseParafiscal).toBe(SMLMV_2027 * 7);
        expect(reforma.aportesEmpleador.salud).toBe(Math.round(SMLMV_2027 * 7 * 0.15));
    });

    it('liquida salario integral sin auxilio, prima ni cesantías y con IBC del 70%', () => {
        const salario = Math.round(SMLMV_2027 * 13);
        const result = calculatePayroll({
            ...baseInput,
            salario,
            tipoSalario: 'integral'
        }, 'vigente');

        expect(salario).toBe(25060698);
        expect(result.devengado.auxilio).toBe(0);
        expect(result.ibc).toBe(Math.round(salario * 0.7));
        expect(result.provisiones.prima).toBe(0);
        expect(result.provisiones.cesantias).toBe(0);
        expect(result.provisiones.interesesCesantias).toBe(0);
        expect(result.provisiones.vacaciones).toBe(Math.round(salario * 0.7 / 24));
        expect(result.dotacionAplica).toBe(false);
    });

    it('desde abril usa la tabla de Fondo de Solidaridad de la Ley 2381', () => {
        const salario = SMLMV_2027 * 4;
        const enero = calculatePayroll({ ...baseInput, salario, mes: 1 }, 'vigente');
        const abril = calculatePayroll({ ...baseInput, salario, mes: 4 }, 'vigente');

        expect(enero.deducciones.porcentajeFsp).toBe(0.01);
        expect(abril.deducciones.porcentajeFsp).toBe(0.015);
        expect(abril.deducciones.fondoSolidaridad).toBe(Math.round(salario * 0.015));
    });
});
