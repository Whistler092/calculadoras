import React, { Component } from 'react';
import {
    Alert,
    Button,
    Checkbox,
    Col,
    ControlLabel,
    FormControl,
    FormGroup,
    Grid,
    HelpBlock,
    ListGroup,
    ListGroupItem,
    Row,
    Table
} from 'react-bootstrap';
import {
    calculateAnnualWithholdingBoth,
    ingresoDesdeRetencion
} from './payroll/calculateWithholding';
import { AVISOS_RETENCION } from './payroll/params2027';
import './withholdingSimulator.css';

function formatMoney(amount) {
    const value = Number(amount) || 0;
    return value.toLocaleString('es-CO', {
        style: 'currency',
        currency: 'COP',
        maximumFractionDigits: 0
    });
}

function formatPercent(amount, base) {
    const numerator = Number(amount) || 0;
    const denominator = Number(base) || 0;
    const percent = denominator > 0 ? (numerator / denominator) * 100 : 0;
    return `${percent.toLocaleString('es-CO', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}%`;
}

function parseDigits(value) {
    const digits = String(value).replace(/[^\d]/g, '');
    return digits ? parseInt(digits, 10) : 0;
}

const MESES = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

function AnnualCapTable({ title, anual }) {
    const mesTope = anual.mesTopeGlobal;
    const mesCambio = anual.mesCambioRetencion;

    return (
        <div className="withholding-annual">
            <h4>{title}</h4>
            <p>
                Tope anual: {anual.topeGlobalUvt} UVT ({formatMoney(anual.topeGlobalAnual)}).
                En el año se usarían {formatMoney(anual.globalUsado)}.
                Quedarían {formatMoney(anual.cupoRestante)}.
            </p>
            {anual.afcAnualSolicitado > 0 && (
                <p>
                    El AFC de este formulario suma {formatMoney(anual.afcAnualSolicitado)} en 12 meses.
                    El tope propio del AFC es {formatMoney(anual.topeAfcAnual)}.
                    {anual.mesTopeAfc
                        ? ` Ese tope de AFC se alcanza en ${MESES[anual.mesTopeAfc - 1]}.`
                        : ' Con ese aporte no se llega al tope propio del AFC.'}
                </p>
            )}
            {mesTope ? (
                <Alert bsStyle="warning" className="withholding-alert">
                    El tope anual de beneficios se alcanza en {MESES[mesTope - 1]}.
                    {mesCambio
                        ? ` Desde ${MESES[mesCambio - 1]} la retención sube porque ya no queda el mismo cupo para bajar la base.`
                        : ' En los meses siguientes el cupo restante limita lo que se puede descontar.'}
                </Alert>
            ) : (
                <Alert bsStyle="success" className="withholding-alert">
                    Con estos valores no se alcanza el tope anual de {anual.topeGlobalUvt} UVT.
                    A diciembre quedarían {formatMoney(anual.cupoRestante)}.
                </Alert>
            )}
            <Table condensed bordered responsive className="withholding-annual-table">
                <thead>
                    <tr>
                        <th>Mes</th>
                        <th>AFC</th>
                        <th>Renta exenta 25%</th>
                        <th>Beneficios aplicados</th>
                        <th>Acumulado del tope</th>
                        <th>Cupo restante</th>
                        <th>Retención</th>
                    </tr>
                </thead>
                <tbody>
                    {anual.meses.map((fila) => (
                        <tr
                            key={fila.mes}
                            className={fila.mes === mesTope || fila.recortePorTopeAnual ? 'withholding-year-hit' : ''}
                        >
                            <td>{MESES[fila.mes - 1]}</td>
                            <td>{formatMoney(fila.afc)}</td>
                            <td>{formatMoney(fila.rentaExenta)}</td>
                            <td>{formatMoney(fila.beneficiosAplicados)}</td>
                            <td>{formatMoney(fila.acumuladoGlobal)}</td>
                            <td>{formatMoney(fila.cupoRestante)}</td>
                            <td>{formatMoney(fila.retencion)}</td>
                        </tr>
                    ))}
                </tbody>
            </Table>
        </div>
    );
}

function MoneyRow({ label, value, strong }) {
    return (
        <div className="withholding-row">
            <span>{strong ? <strong>{label}</strong> : label}</span>
            <span className="withholding-money">
                {strong ? <strong>{formatMoney(value)}</strong> : formatMoney(value)}
            </span>
        </div>
    );
}

class BenefitField extends Component {
    constructor(props) {
        super(props);
        this.state = { expanded: false };
    }

    toggleHelp = () => {
        this.setState({ expanded: !this.state.expanded });
    }

    render() {
        const {
            label,
            queEs,
            cuando,
            quePoner,
            regla,
            placeholder,
            active,
            value,
            onToggle,
            onValue,
            benefit
        } = this.props;
        const expanded = this.state.expanded;

        return (
            <div className="withholding-benefit">
                <div className="withholding-benefit-header">
                    <Checkbox checked={active} onChange={onToggle}>{label}</Checkbox>
                    <Button
                        bsStyle="link"
                        className="withholding-expand"
                        aria-expanded={expanded}
                        onClick={this.toggleHelp}
                    >
                        {expanded ? 'Ocultar explicación' : 'Ver explicación'}
                    </Button>
                </div>
                {expanded && (
                    <div className="withholding-help">
                        <p>{queEs}</p>
                        <p><strong>Cuándo marcarlo.</strong> {cuando}</p>
                        <p><strong>Qué poner.</strong> {quePoner}</p>
                        <p><strong>Tope.</strong> {regla}</p>
                    </div>
                )}
                {active && (
                    <FormGroup>
                        <FormControl
                            type="text"
                            inputMode="numeric"
                            value={value}
                            placeholder={placeholder}
                            onChange={onValue}
                        />
                        {benefit && (
                            <HelpBlock>
                                Se usa {formatMoney(benefit.aplicado)}.
                                {benefit.exceso > 0 ? ` Quedan por fuera ${formatMoney(benefit.exceso)}.` : ''}
                                {benefit.motivo ? ` ${benefit.motivo}` : ''}
                            </HelpBlock>
                        )}
                    </FormGroup>
                )}
            </div>
        );
    }
}

function ScenarioResult({ title, result, tone, ahorro }) {
    return (
        <ListGroup className="withholding-scenario">
            <ListGroupItem bsStyle={tone}>
                <h4 className="list-group-item-heading">{title}</h4>
                <MoneyRow label="Ingresos de renta de trabajo" value={result.ingresos} />
                <MoneyRow label="Canasta exenta" value={result.canasta.aplicado} />
                <MoneyRow label="Cesantías exentas" value={result.cesantias.aplicado} />
                <MoneyRow label="Ingresos brutos" value={result.ingresosBrutos} strong />
            </ListGroupItem>
            <ListGroupItem>
                <h4 className="list-group-item-heading">Aportes obligatorios</h4>
                <MoneyRow label="Salud" value={result.aportes.salud} />
                <MoneyRow label="Pensión" value={result.aportes.pension} />
                <MoneyRow label="Fondo de Solidaridad" value={result.aportes.fondoSolidaridad} />
                <MoneyRow label="Pensión voluntaria obligatoria" value={result.voluntarioObligatorio.aplicado} />
                <MoneyRow label="Renta líquida" value={result.rentaLiquida} strong />
            </ListGroupItem>
            <ListGroupItem>
                <h4 className="list-group-item-heading">Beneficios tributarios</h4>
                <MoneyRow label="Medicina prepagada" value={result.prepagada.aplicado} />
                <MoneyRow label="Dependientes" value={result.dependientes.aplicado} />
                <MoneyRow label="Intereses de vivienda" value={result.vivienda.aplicado} />
                <MoneyRow label="AFC y pensión voluntaria" value={result.afc.aplicado} />
                <MoneyRow label="Total deducciones" value={result.totalDeducciones} />
                <MoneyRow label="Base neta" value={result.baseNeta} />
                <MoneyRow label="Renta exenta del 25%" value={result.rentaExenta} />
                <MoneyRow label="Tope global de beneficios" value={result.topeGlobal} />
                <MoneyRow label="Beneficios aplicados" value={result.beneficiosAplicados} strong />
                {result.beneficiosRecortados > 0 && (
                    <p className="withholding-note">
                        El tope del 40% dejó por fuera {formatMoney(result.beneficiosRecortados)}.
                    </p>
                )}
            </ListGroupItem>
            <ListGroupItem bsStyle="success">
                <h4 className="list-group-item-heading">Retención</h4>
                <MoneyRow label="Base gravable" value={result.baseGravable} />
                <div className="withholding-row">
                    <span>Base en UVT</span>
                    <span className="withholding-money">{result.baseUvt.toFixed(2)}</span>
                </div>
                <MoneyRow label="Retención del periodo" value={result.retencion} strong />
                <div className="withholding-row">
                    <span>Porcentaje de los ingresos brutos</span>
                    <span className="withholding-money">
                        <strong>{formatPercent(result.retencion, result.ingresosBrutos)}</strong>
                    </span>
                </div>
                <p className="withholding-note">
                    Esta retención representa el {formatPercent(result.retencion, result.ingresosBrutos)} de tus ingresos brutos.
                    UVT usada: {formatMoney(result.uvt)}.
                    {ahorro > 0 ? ` Los beneficios bajan la retención en ${formatMoney(ahorro)}.` : ' Sin beneficios activos, la retención no baja.'}
                </p>
            </ListGroupItem>
        </ListGroup>
    );
}

class WithholdingSimulator extends Component {
    constructor(props) {
        super(props);
        this.state = {
            ingresos: '10000000',
            mes: '1',
            procedimiento: '1',
            porcentajeProcedimiento2: '18.74',
            promedioCesantias: '',
            canastaActiva: false,
            canasta: '',
            cesantiasActivas: false,
            cesantias: '',
            voluntarioObligatorioActivo: false,
            voluntarioObligatorio: '',
            prepagadaActiva: false,
            prepagada: '',
            dependientesActivos: false,
            dependientes: '',
            viviendaActiva: false,
            vivienda: '',
            afcActivo: false,
            afc: ''
        };
    }

    buildInput() {
        return {
            ingresos: parseDigits(this.state.ingresos),
            mes: this.state.mes,
            procedimiento: this.state.procedimiento,
            porcentajeProcedimiento2: this.state.porcentajeProcedimiento2,
            promedioCesantias: parseDigits(this.state.promedioCesantias),
            canastaActiva: this.state.canastaActiva,
            canasta: parseDigits(this.state.canasta),
            cesantiasActivas: this.state.cesantiasActivas,
            cesantias: parseDigits(this.state.cesantias),
            voluntarioObligatorioActivo: this.state.voluntarioObligatorioActivo,
            voluntarioObligatorio: parseDigits(this.state.voluntarioObligatorio),
            prepagadaActiva: this.state.prepagadaActiva,
            prepagada: parseDigits(this.state.prepagada),
            dependientesActivos: this.state.dependientesActivos,
            dependientes: this.state.dependientes === '' ? '' : parseDigits(this.state.dependientes),
            viviendaActiva: this.state.viviendaActiva,
            vivienda: parseDigits(this.state.vivienda),
            afcActivo: this.state.afcActivo,
            afc: parseDigits(this.state.afc)
        };
    }

    handleText = (field) => (event) => {
        const raw = event.target.value;
        const value = field === 'porcentajeProcedimiento2'
            ? raw.replace(/[^\d.]/g, '')
            : raw.replace(/[^\d]/g, '');
        this.setState({ [field]: value });
    }

    handleToggle = (field) => (event) => {
        this.setState({ [field]: event.target.checked });
    }

    handleSelect = (field) => (event) => {
        this.setState({ [field]: event.target.value });
    }

    render() {
        const input = this.buildInput();
        const anual = calculateAnnualWithholdingBoth(input);
        const mesIndex = Math.min(Math.max(parseInt(input.mes, 10) || 1, 1), 12) - 1;
        const resultados = {
            vigente: anual.vigente.meses[mesIndex].detalle,
            reforma: anual.reforma.meses[mesIndex].detalle
        };
        const anualSinBeneficios = calculateAnnualWithholdingBoth({
            ...input,
            canastaActiva: false,
            cesantiasActivas: false,
            voluntarioObligatorioActivo: false,
            prepagadaActiva: false,
            dependientesActivos: false,
            viviendaActiva: false,
            afcActivo: false
        });
        const sinBeneficios = {
            vigente: anualSinBeneficios.vigente.meses[mesIndex].detalle,
            reforma: anualSinBeneficios.reforma.meses[mesIndex].detalle
        };
        const umbralVigente = ingresoDesdeRetencion(input, 'vigente');
        const umbralReforma = ingresoDesdeRetencion(input, 'reforma');
        const vigente = resultados.vigente;
        const uvt = vigente.uvt;
        const topeCanastaSalario = Math.round(310 * uvt);
        const topeCanastaPago = Math.round(41 * uvt);
        const topeCesantias = Math.round(350 * uvt);
        const topePrepagada = Math.round(16 * uvt);
        const topeDependientes = Math.round(32 * uvt);
        const topeVivienda = Math.round(100 * uvt);
        const topeAfcMes = Math.round((3800 * uvt) / 12);
        const topeVoluntarioMes = Math.round((2500 * uvt) / 12);

        return (
            <Grid className="withholding-simulator">
                <Row>
                    <Col xs={12}>
                        <h1>Simulador de Retención</h1>
                        <Alert bsStyle="warning" className="withholding-alert">
                            <strong>Depuración guiada.</strong>
                            <ul>
                                {AVISOS_RETENCION.map((aviso) => (
                                    <li key={aviso}>{aviso}</li>
                                ))}
                            </ul>
                        </Alert>

                        <Row>
                            <Col xs={12} md={4}>
                                <FormGroup>
                                    <ControlLabel>Ingresos del periodo</ControlLabel>
                                    <FormControl
                                        type="text"
                                        inputMode="numeric"
                                        value={this.state.ingresos}
                                        onChange={this.handleText('ingresos')}
                                    />
                                    <HelpBlock>
                                        Escribe lo que te pagan en este mes: salario, comisiones y demás pagos laborales.
                                        No sumes enero, febrero y marzo. El auxilio de transporte no entra.
                                        Si este mes también te pagaron canasta o cesantías, inclúyelas aquí.
                                    </HelpBlock>
                                </FormGroup>
                            </Col>
                            <Col xs={12} md={4}>
                                <FormGroup>
                                    <ControlLabel>Procedimiento</ControlLabel>
                                    <FormControl
                                        componentClass="select"
                                        value={this.state.procedimiento}
                                        onChange={this.handleSelect('procedimiento')}
                                    >
                                        <option value="1">Procedimiento 1: tabla del mes</option>
                                        <option value="2">Procedimiento 2: porcentaje fijo</option>
                                    </FormControl>
                                </FormGroup>
                            </Col>
                            <Col xs={12} md={4}>
                                <FormGroup>
                                    <ControlLabel>Mes</ControlLabel>
                                    <FormControl
                                        componentClass="select"
                                        value={this.state.mes}
                                        onChange={this.handleSelect('mes')}
                                    >
                                        {MESES.map((nombre, index) => (
                                            <option key={nombre} value={String(index + 1)}>{nombre}</option>
                                        ))}
                                    </FormControl>
                                    <HelpBlock>
                                        El mes cambia el Fondo de Solidaridad: desde abril aplica la tabla nueva.
                                        No suma los meses anteriores.
                                    </HelpBlock>
                                </FormGroup>
                            </Col>
                        </Row>

                        {this.state.procedimiento === '2' && (
                            <FormGroup>
                                <ControlLabel>Porcentaje fijo del procedimiento 2</ControlLabel>
                                <FormControl
                                    type="text"
                                    value={this.state.porcentajeProcedimiento2}
                                    onChange={this.handleText('porcentajeProcedimiento2')}
                                />
                                <HelpBlock>El reporte de nómina de diciembre de 2026 usa un porcentaje fijo. Puedes cambiarlo.</HelpBlock>
                            </FormGroup>
                        )}

                        <h3>Lo que puedes descontar</h3>
                        <p>
                            Cada casilla es un beneficio distinto. Márcala solo si te aplica este mes.
                            Si no tienes ese beneficio, déjala sin marcar. Usa Ver explicación para saber
                            qué es y qué valor poner. El simulador aplica el tope legal y muestra cuánto
                            alcanza a bajar la retención. Los valores en pesos usan la UVT de {formatMoney(uvt)}.
                        </p>

                        <BenefitField
                            label="Canasta o alimentación pagada a terceros"
                            queEs="Es un pago de comida o mercado que tu empresa le hace a un tercero, por ejemplo un supermercado, un restaurante o una empresa de bonos de alimentación. Ese pago puede no sumar a la retención."
                            cuando="Márcalo solo si este mes tu empresa pagó esa canasta o alimentación a un tercero. Si te dieron el dinero a ti, o si no tienes este beneficio, déjalo sin marcar."
                            quePoner="Escribe el valor que la empresa pagó este mes por esa canasta, no tu salario. Incluye ese mismo valor dentro de Ingresos del periodo, porque el simulador lo resta después si cumple las condiciones."
                            regla={`No es gravable si el ingreso del mes no supera 310 UVT (${formatMoney(topeCanastaSalario)}) y el pago no supera 41 UVT (${formatMoney(topeCanastaPago)}).`}
                            placeholder="Valor de la canasta de este mes"
                            active={this.state.canastaActiva}
                            value={this.state.canasta}
                            onToggle={this.handleToggle('canastaActiva')}
                            onValue={this.handleText('canasta')}
                            benefit={vigente.canasta}
                        />
                        <BenefitField
                            label="Cesantías e intereses exentos"
                            queEs="Las cesantías y sus intereses pueden quedar exentos de retención. En un mes normal de salario este valor es cero."
                            cuando="Márcalo solo en el mes en que te pagaron o consignaron cesantías o intereses de cesantías. Si este mes solo te pagaron el salario, déjalo sin marcar."
                            quePoner="Escribe el valor de cesantías e intereses que te pagaron este mes. Inclúyelo también en Ingresos del periodo. Luego indica el promedio de lo que ganaste en los últimos 6 meses."
                            regla={`Quedan exentos si el promedio de los últimos 6 meses no supera 350 UVT (${formatMoney(topeCesantias)}).`}
                            placeholder="Cesantías e intereses pagados este mes"
                            active={this.state.cesantiasActivas}
                            value={this.state.cesantias}
                            onToggle={this.handleToggle('cesantiasActivas')}
                            onValue={this.handleText('cesantias')}
                            benefit={vigente.cesantias}
                        />
                        {this.state.cesantiasActivas && (
                            <FormGroup>
                                <ControlLabel>Promedio de ingresos de los últimos 6 meses</ControlLabel>
                                <FormControl
                                    type="text"
                                    value={this.state.promedioCesantias}
                                    onChange={this.handleText('promedioCesantias')}
                                    placeholder="Promedio mensual de los últimos 6 meses"
                                />
                                <HelpBlock>
                                    Suma lo que ganaste en los últimos 6 meses y divide entre 6.
                                    Si lo dejas vacío, el simulador usa el ingreso de este mes.
                                </HelpBlock>
                            </FormGroup>
                        )}
                        <BenefitField
                            label="Aporte voluntario a pensión obligatoria"
                            queEs="Es un aporte extra que tú haces al fondo de pensión obligatoria, Colpensiones o tu AFP, además del 4% que ya te descuentan. No es la pensión voluntaria ni la cuenta AFC."
                            cuando="Márcalo si este mes hiciste ese aporte extra al fondo obligatorio. Si solo te descuentan el 4% de siempre, déjalo sin marcar."
                            quePoner="Escribe el valor extra que aportaste este mes a la pensión obligatoria."
                            regla={`Ese aporte no hace base de retención. El tope es 25% del ingreso y 2.500 UVT al año, unos ${formatMoney(topeVoluntarioMes)} al mes.`}
                            placeholder="Aporte extra de este mes"
                            active={this.state.voluntarioObligatorioActivo}
                            value={this.state.voluntarioObligatorio}
                            onToggle={this.handleToggle('voluntarioObligatorioActivo')}
                            onValue={this.handleText('voluntarioObligatorio')}
                            benefit={vigente.voluntarioObligatorio}
                        />
                        <BenefitField
                            label="Medicina prepagada o seguro de salud"
                            queEs="Es lo que pagas de tu bolsillo por medicina prepagada, plan complementario o seguro de salud, para ti, tu cónyuge o tus hijos."
                            cuando="Márcalo si pagas una de esas pólizas y tienes el certificado de la entidad. El aporte obligatorio a la EPS no va aquí: ese ya se descuenta solo."
                            quePoner="Escribe la cuota que pagaste este mes por esa póliza."
                            regla={`Hasta 16 UVT al mes (${formatMoney(topePrepagada)}), con certificado de la entidad. Si pagas más, el simulador usa solo el tope.`}
                            placeholder="Cuota de este mes"
                            active={this.state.prepagadaActiva}
                            value={this.state.prepagada}
                            onToggle={this.handleToggle('prepagadaActiva')}
                            onValue={this.handleText('prepagada')}
                            benefit={vigente.prepagada}
                        />
                        <BenefitField
                            label="Dependientes"
                            queEs="Es una deducción si tienes personas a cargo, por ejemplo hijos, cónyuge o padres que dependen económicamente de ti, según las reglas de retención."
                            cuando="Márcalo si tienes al menos un dependiente que puedas certificar ante la empresa. No tienes que calcular un gasto: la deducción es un valor fijo con tope."
                            quePoner="Puedes dejar el valor vacío. El simulador usa el tope. Si quieres simular un valor menor, escríbelo."
                            regla={`Hasta 10% del ingreso bruto y máximo 32 UVT al mes (${formatMoney(topeDependientes)}).`}
                            placeholder="Déjalo vacío para usar el tope"
                            active={this.state.dependientesActivos}
                            value={this.state.dependientes}
                            onToggle={this.handleToggle('dependientesActivos')}
                            onValue={this.handleText('dependientes')}
                            benefit={vigente.dependientes}
                        />
                        <BenefitField
                            label="Intereses de vivienda o leasing habitacional"
                            queEs="Son los intereses del crédito hipotecario o del leasing habitacional de tu vivienda. La cuota completa no entra: solo la parte de intereses."
                            cuando="Márcalo si estás pagando ese crédito y el banco te puede certificar los intereses. El arriendo no aplica."
                            quePoner="Escribe los intereses que pagaste este mes, sin capital ni seguros."
                            regla={`Hasta 100 UVT al mes (${formatMoney(topeVivienda)}), con certificado del banco.`}
                            placeholder="Intereses pagados este mes"
                            active={this.state.viviendaActiva}
                            value={this.state.vivienda}
                            onToggle={this.handleToggle('viviendaActiva')}
                            onValue={this.handleText('vivienda')}
                            benefit={vigente.vivienda}
                        />
                        <BenefitField
                            label="Cuenta AFC o pensión voluntaria"
                            queEs="Es lo que consignas en una cuenta AFC o en un fondo de pensión voluntaria. Es distinto del aporte extra a la pensión obligatoria."
                            cuando="Márcalo si este mes hiciste ese aporte. Si no tienes cuenta AFC ni pensión voluntaria, déjalo sin marcar."
                            quePoner="Escribe el valor consignado este mes. Si tienes las dos, suma AFC y pensión voluntaria."
                            regla={`Hasta 30% del ingreso y 3.800 UVT al año, unos ${formatMoney(topeAfcMes)} al mes, sumando AFC y pensión voluntaria.`}
                            placeholder="Aporte de este mes"
                            active={this.state.afcActivo}
                            value={this.state.afc}
                            onToggle={this.handleToggle('afcActivo')}
                            onValue={this.handleText('afc')}
                            benefit={vigente.afc}
                        />

                        <Alert bsStyle="info" className="withholding-alert">
                            Sin beneficios, la retención vigente empieza cerca de {formatMoney(umbralVigente)} de ingreso mensual.
                            En el escenario de la reforma, cerca de {formatMoney(umbralReforma)}.
                            Con tus beneficios activos, la retención vigente pasa de {formatMoney(sinBeneficios.vigente.retencion)} a {formatMoney(vigente.retencion)}.
                        </Alert>

                        <Row>
                            <Col xs={12} md={6}>
                                <ScenarioResult
                                    title="Reglas vigentes"
                                    result={resultados.vigente}
                                    tone="info"
                                    ahorro={sinBeneficios.vigente.retencion - resultados.vigente.retencion}
                                />
                            </Col>
                            <Col xs={12} md={6}>
                                <ScenarioResult
                                    title="Escenario Ley de Rescate"
                                    result={resultados.reforma}
                                    tone="warning"
                                    ahorro={sinBeneficios.reforma.retencion - resultados.reforma.retencion}
                                />
                            </Col>
                        </Row>

                        <h3>Tope anual de beneficios</h3>
                        <p>
                            La retención baja por las deducciones
                            y por la renta exenta del 25%. Esa suma no puede pasar de 1.340 UVT en el año
                            ({formatMoney(anual.vigente.topeGlobalAnual)} con la UVT vigente).
                            El AFC entra en esa suma, junto con medicina prepagada, dependientes e intereses de vivienda.
                            También sigue el tope del 40% de la renta líquida.
                        </p>
                        <p>
                            La tabla repite cada mes el ingreso y los beneficios de este formulario.
                            No incluye cesantías, porque no se pagan todos los meses.
                            Si un mes el acumulado llega al tope, en los meses siguientes queda menos cupo
                            y la retención puede subir, aunque el AFC siga igual.
                        </p>
                        <AnnualCapTable title="Reglas vigentes" anual={anual.vigente} />
                        <AnnualCapTable title="Escenario Ley de Rescate" anual={anual.reforma} />
                    </Col>
                </Row>
            </Grid>
        );
    }
}

export default WithholdingSimulator;
