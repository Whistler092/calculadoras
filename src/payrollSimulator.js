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
    OverlayTrigger,
    Row,
    Tooltip
} from 'react-bootstrap';
import { calculateBothScenarios } from './payroll/calculatePayroll';
import { AVISOS_NORMATIVOS, SMLMV_2027 } from './payroll/params2027';
import './payrollSimulator.css';

const MESES = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

function formatMoney(amount) {
    const value = Number(amount) || 0;
    return value.toLocaleString('es-CO', {
        style: 'currency',
        currency: 'COP',
        maximumFractionDigits: 0
    });
}

function formatPercent(rate) {
    return `${(rate * 100).toLocaleString('es-CO', { maximumFractionDigits: 2 })}%`;
}

function parseSalario(value) {
    const digits = String(value).replace(/[^\d]/g, '');
    return digits ? parseInt(digits, 10) : 0;
}

function MoneyRow({ label, value, strong }) {
    return (
        <div className="payroll-row">
            <span>{strong ? <strong>{label}</strong> : label}</span>
            <span className="payroll-list-money">
                {strong ? <strong>{formatMoney(value)}</strong> : formatMoney(value)}
            </span>
        </div>
    );
}

function ScenarioResult({ title, result, tone }) {
    return (
        <ListGroup className="payroll-scenario">
            <ListGroupItem bsStyle={tone}>
                <h4 className="list-group-item-heading">{title}</h4>
                <div>
                    <MoneyRow label="Salario básico" value={result.devengado.basico} />
                    <MoneyRow label="Auxilio de transporte" value={result.devengado.auxilio} />
                    <MoneyRow label="Total devengado" value={result.devengado.total} strong />
                </div>
            </ListGroupItem>
            <ListGroupItem bsStyle="danger">
                <h4 className="list-group-item-heading">Deducciones del trabajador</h4>
                <div>
                    <MoneyRow
                        label={`Salud (${formatPercent(result.deducciones.porcentajeSalud)})`}
                        value={result.deducciones.salud}
                    />
                    <MoneyRow label="Pensión (4%)" value={result.deducciones.pension} />
                    <MoneyRow
                        label={`Fondo de Solidaridad (${formatPercent(result.deducciones.porcentajeFsp)})`}
                        value={result.deducciones.fondoSolidaridad}
                    />
                    <MoneyRow label="Retención en la fuente" value={result.deducciones.retencion} />
                    <MoneyRow label="Total deducciones" value={result.deducciones.total} strong />
                </div>
            </ListGroupItem>
            <ListGroupItem bsStyle="success">
                <h4 className="list-group-item-heading">Neto pagado</h4>
                <div>
                    <MoneyRow label="Neto a pagar" value={result.netoPagado} strong />
                </div>
            </ListGroupItem>
            <ListGroupItem bsStyle="info">
                <h4 className="list-group-item-heading">Costo del empleador</h4>
                <div>
                    <MoneyRow label="Salud empleador" value={result.aportesEmpleador.salud} />
                    <MoneyRow label="Pensión empleador (12%)" value={result.aportesEmpleador.pension} />
                    <MoneyRow
                        label={`ARL clase ${result.claseRiesgo}`}
                        value={result.aportesEmpleador.arl}
                    />
                    <MoneyRow label="Caja de compensación (4%)" value={result.aportesEmpleador.caja} />
                    <MoneyRow label="SENA" value={result.aportesEmpleador.sena} />
                    <MoneyRow label="ICBF" value={result.aportesEmpleador.icbf} />
                    <MoneyRow label="Prima" value={result.provisiones.prima} />
                    <MoneyRow label="Cesantías" value={result.provisiones.cesantias} />
                    <MoneyRow label="Intereses de cesantías" value={result.provisiones.interesesCesantias} />
                    <MoneyRow label="Vacaciones" value={result.provisiones.vacaciones} />
                    <div className="payroll-row">
                        <span>Dotación</span>
                        <span className="payroll-list-money">
                            {result.dotacionAplica ? 'Aplica, en especie' : 'No aplica'}
                        </span>
                    </div>
                    <MoneyRow label="Costo total empleador" value={result.costoEmpleador} strong />
                </div>
            </ListGroupItem>
            <ListGroupItem>
                <small>
                    IBC: {formatMoney(result.ibc)}. {result.aportesEmpleador.esquemaParafiscal}.
                    UVT de retención: {formatMoney(result.deducciones.retencionDetalle.uvt)}.
                </small>
            </ListGroupItem>
        </ListGroup>
    );
}

class PayrollSimulator extends Component {
    constructor(props) {
        super(props);
        this.handleSubmit = this.handleSubmit.bind(this);

        this.state = {
            salarioTexto: String(SMLMV_2027),
            dias: '30',
            tipoSalario: 'ordinario',
            exonerado1141: true,
            claseRiesgo: '1',
            mes: '1',
            resultados: null
        };
    }

    componentDidMount() {
        this.recalcular();
    }

    buildInput() {
        return {
            salario: parseSalario(this.state.salarioTexto),
            dias: this.state.dias,
            tipoSalario: this.state.tipoSalario,
            exonerado1141: this.state.exonerado1141,
            claseRiesgo: this.state.claseRiesgo,
            mes: this.state.mes
        };
    }

    recalcular() {
        this.setState({
            resultados: calculateBothScenarios(this.buildInput())
        });
    }

    handleSubmit(event) {
        event.preventDefault();
        this.recalcular();
    }

    handleSalarioChange = (event) => {
        this.setState({ salarioTexto: event.target.value.replace(/[^\d]/g, '') });
    }

    handleFieldChange = (field) => (event) => {
        const value = event.target.type === 'checkbox'
            ? event.target.checked
            : event.target.value;
        this.setState({ [field]: value });
    }

    getDaysValidation() {
        const days = parseInt(this.state.dias, 10);
        if (days >= 1 && days <= 30) {
            return 'success';
        }
        return 'error';
    }

    render() {
        const resultados = this.state.resultados;
        const advertencias = resultados
            ? Array.from(new Set([
                ...resultados.vigente.advertencias,
                ...resultados.reforma.advertencias
            ]))
            : [];

        return (
            <Grid className="payroll-simulator">
                <Row className="show-grid">
                    <Col xs={12}>
                        <h1>Simulador de Sueldos 2027</h1>
                        <Alert bsStyle="warning" className="payroll-alert">
                            <strong>Cifras y normas pendientes.</strong>
                            <ul>
                                {AVISOS_NORMATIVOS.map((aviso) => (
                                    <li key={aviso}>{aviso}</li>
                                ))}
                            </ul>
                        </Alert>

                        <form onSubmit={this.handleSubmit} noValidate>
                            <Row>
                                <Col xs={12} md={6}>
                                    <FormGroup>
                                        <ControlLabel>Sueldo básico mensual</ControlLabel>
                                        <FormControl
                                            type="text"
                                            inputMode="numeric"
                                            value={this.state.salarioTexto}
                                            onChange={this.handleSalarioChange}
                                        />
                                        <HelpBlock>
                                            Mínimo 2027: {formatMoney(SMLMV_2027)}. Escriba el valor sin puntos.
                                        </HelpBlock>
                                    </FormGroup>
                                </Col>
                                <Col xs={12} md={6}>
                                    <FormGroup validationState={this.getDaysValidation()}>
                                        <ControlLabel>Días liquidados</ControlLabel>
                                        <FormControl
                                            type="number"
                                            min="1"
                                            max="30"
                                            value={this.state.dias}
                                            onChange={this.handleFieldChange('dias')}
                                        />
                                    </FormGroup>
                                </Col>
                            </Row>
                            <Row>
                                <Col xs={12} md={4}>
                                    <FormGroup>
                                        <ControlLabel>Tipo de salario</ControlLabel>
                                        <FormControl
                                            componentClass="select"
                                            value={this.state.tipoSalario}
                                            onChange={this.handleFieldChange('tipoSalario')}
                                        >
                                            <option value="ordinario">Ordinario</option>
                                            <option value="integral">Integral</option>
                                        </FormControl>
                                    </FormGroup>
                                </Col>
                                <Col xs={12} md={4}>
                                    <FormGroup>
                                        <ControlLabel>Clase de riesgo ARL</ControlLabel>
                                        <FormControl
                                            componentClass="select"
                                            value={this.state.claseRiesgo}
                                            onChange={this.handleFieldChange('claseRiesgo')}
                                        >
                                            <option value="1">I - 0,522%</option>
                                            <option value="2">II - 1,044%</option>
                                            <option value="3">III - 2,436%</option>
                                            <option value="4">IV - 4,350%</option>
                                            <option value="5">V - 6,960%</option>
                                        </FormControl>
                                    </FormGroup>
                                </Col>
                                <Col xs={12} md={4}>
                                    <FormGroup>
                                        <ControlLabel>Mes de liquidación 2027</ControlLabel>
                                        <FormControl
                                            componentClass="select"
                                            value={this.state.mes}
                                            onChange={this.handleFieldChange('mes')}
                                        >
                                            {MESES.map((nombre, index) => (
                                                <option key={nombre} value={String(index + 1)}>
                                                    {nombre}
                                                </option>
                                            ))}
                                        </FormControl>
                                        <HelpBlock>
                                            Desde abril cambia la tabla del Fondo de Solidaridad.
                                        </HelpBlock>
                                    </FormGroup>
                                </Col>
                            </Row>
                            <div className="payroll-checkbox-row">
                                <Checkbox
                                    checked={this.state.exonerado1141}
                                    onChange={this.handleFieldChange('exonerado1141')}
                                >
                                    El empleador aplica la exoneración del artículo 114-1
                                </Checkbox>
                                <OverlayTrigger
                                    placement="right"
                                    overlay={(
                                        <Tooltip id="tooltip-114-1">
                                            Esta exoneración es un beneficio del empleador, no del trabajador.
                                            Si aplica, la empresa no paga salud del empleador (8,5 %), SENA (2 %) ni ICBF (3 %)
                                            por salarios bajo el tope legal. No reduce la retención en la fuente ni los
                                            descuentos de salud, pensión o Fondo de Solidaridad del trabajador.
                                            Hoy el tope es menos de 10 salarios mínimos. En el escenario de la Ley de Rescate,
                                            la exoneración llegaría hasta 3 salarios mínimos y, por encima, se cobraría solo el exceso.
                                        </Tooltip>
                                    )}
                                >
                                    <button
                                        type="button"
                                        className="payroll-help"
                                        aria-label="Qué es la exoneración del artículo 114-1"
                                    >
                                        ?
                                    </button>
                                </OverlayTrigger>
                            </div>
                            <Button type="submit" bsStyle="primary">Calcular</Button>
                        </form>

                        {advertencias.length > 0 && (
                            <Alert bsStyle="danger" className="payroll-alert">
                                <ul>
                                    {advertencias.map((aviso) => (
                                        <li key={aviso}>{aviso}</li>
                                    ))}
                                </ul>
                            </Alert>
                        )}

                        {resultados && (
                            <div>
                                <hr />
                                <Row>
                                    <Col xs={12} md={6}>
                                        <ScenarioResult
                                            title="Reglas vigentes"
                                            result={resultados.vigente}
                                            tone="info"
                                        />
                                    </Col>
                                    <Col xs={12} md={6}>
                                        <ScenarioResult
                                            title="Escenario Ley de Rescate"
                                            result={resultados.reforma}
                                            tone="warning"
                                        />
                                    </Col>
                                </Row>
                            </div>
                        )}
                    </Col>
                </Row>
            </Grid>
        );
    }
}

export default PayrollSimulator;
