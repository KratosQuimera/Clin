
package ModeloDAO;

import ModeloBeans.BeansAgenda;
import ModeloConnection.conexaoBD;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.util.logging.Level;
import java.util.logging.Logger;
import javax.swing.JOptionPane;


public class DaoAgenda {
    BeansAgenda agenda = new BeansAgenda();
    conexaoBD conex = new conexaoBD();
    conexaoBD conexPac = new conexaoBD();
    conexaoBD conexaoMedico = new conexaoBD();
    int codpac;
    int codmed;
    
    
    public void Salvar(BeansAgenda agenda){
      BuscarPaciente(agenda.getNomePac());
        BuscarMedico(agenda.getNomeMed());
    conex.conexao();
    
        try {
            PreparedStatement pst = conex.con.prepareStatement("insert into agenda(age_nome, age_nomemed, age_dt, age_periodo, age_motivo, age_status)values(?,?,?,?,?,?)");
            pst.setInt(1, codpac);
            pst.setInt(2, codmed);
            pst.setDate(3,new java.sql.Date(agenda.getDataAge().getTime()));
            pst.setString(4,agenda.getPeriodo());
            pst.setString(5,agenda.getMotivo());
            pst.setString(6,agenda.getStatus());
            pst.execute();
            JOptionPane.showMessageDialog(null,"Salvo");
        } catch (SQLException ex) {
           JOptionPane.showMessageDialog(null,"erro ao inserir dados na agenda"+ex);
        }
    
    
    conex.desconecta();
    
    }
    
    public void BuscarMedico(String nomeMedico){
    conexaoMedico.conexao();
    conexaoMedico.executaSql("select *from medico  where nome_medico = '" + nomeMedico+ "'");
        try {
            conexaoMedico.rs.first();
            codmed = conexaoMedico.rs.getInt("cod_medico");
        } catch (SQLException ex) {
            JOptionPane.showMessageDialog(null,"erro ao buscar medico");
        }
    
    }
    
    public void BuscarPaciente(String nomePaciente){
    conexPac.conexao();
    conexPac.executaSql("select *from pacientes  where pac_nome = '" + nomePaciente+ "'");
        try {
            conexPac.rs.first();
             codpac = conexPac.rs.getInt("pac_codigo");
        } catch (SQLException ex) {
            JOptionPane.showMessageDialog(null,"erro ao buscar paciente");
    
    }
    }
        
}
