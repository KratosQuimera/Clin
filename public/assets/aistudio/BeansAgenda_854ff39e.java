/*
 * To change this license header, choose License Headers in Project Properties.
 * To change this template file, choose Tools | Templates
 * and open the template in the editor.
 */
package ModeloBeans;

import java.util.Date;


/**
 *
 * @author wgmnt
 */
public class BeansAgenda {
    private int CodAge;
    private String NomePac;
    private String NomeMed;
    private Date DataAge;
    private String Periodo;
    private String Motivo;
    private String Status;

    public int getCodAge() {
        return CodAge;
    }

    public void setCodAge(int CodAge) {
        this.CodAge = CodAge;
    }

    public Date getDataAge() {
        return DataAge;
    }

    public void setDataAge(Date DataAge) {
        this.DataAge = DataAge;
    }

    public String getPeriodo() {
        return Periodo;
    }

    public void setPeriodo(String Periodo) {
        this.Periodo = Periodo;
    }

    public String getMotivo() {
        return Motivo;
    }

    public void setMotivo(String Motivo) {
        this.Motivo = Motivo;
    }

    public String getStatus() {
        return Status;
    }

    public void setStatus(String Status) {
        this.Status = Status;
    }

    public String getNomePac() {
        return NomePac;
    }

    public void setNomePac(String NomePac) {
        this.NomePac = NomePac;
    }

    public String getNomeMed() {
        return NomeMed;
    }

    public void setNomeMed(String NomeMed) {
        this.NomeMed = NomeMed;
    }
    
            
    
}
