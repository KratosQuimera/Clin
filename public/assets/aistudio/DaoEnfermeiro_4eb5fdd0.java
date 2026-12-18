/*
 * To change this license header, choose License Headers in Project Properties.
 * To change this template file, choose Tools | Templates
 * and open the template in the editor.
 */
package ModeloDAO;

import ModeloBeans.BeansEnfermeiros;
import ModeloConnection.conexaoBD;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.util.logging.Level;
import java.util.logging.Logger;
import javax.swing.JOptionPane;

/**
 *
 * @author wgmnt
 */
public class DaoEnfermeiro {
      
    BeansEnfermeiros mod = new BeansEnfermeiros();
    conexaoBD conex = new conexaoBD();
    
    public void Salvar( BeansEnfermeiros mod){
        conex.conexao();
        try {
            PreparedStatement pst = conex.con.prepareStatement("insert into enfermeiro(enf_nome,enf_setor,enf_turno,enf_coren)values(?,?,?,?)");
            pst.setString(1,mod.getNomeEnf());
            pst.setString(2,mod.getSetorEnf());
            pst.setString(3,mod.getTurnoEnf());
            pst.setInt(4,mod.getCorenEnf());
            
            pst.execute();       
            JOptionPane.showMessageDialog(null, "Dados inseridos com Sucesso !!");
        } catch (SQLException ex) {
            JOptionPane.showMessageDialog(null, "Dados não inseridos !! \n erro" +ex);
            Logger.getLogger(DaoEnfermeiro.class.getName()).log(Level.ALL.SEVERE, null, ex);
        }
   
        conex.desconecta();
  
    }
    
     public void Editar(BeansEnfermeiros mod){
        conex.conexao();
        try {
            PreparedStatement pst = conex.con.prepareStatement("update enfermeiro set enf_nome=?, enf_setor=?,enf_turno=? ,enf_coren=? where enf_cod=?");
            pst.setString(1,mod.getNomeEnf());
            pst.setInt(2,mod.getCorenEnf());
            pst.setString(3,mod.getSetorEnf());
            pst.setString(4,mod.getTurnoEnf());
            pst.setInt(5,mod.getCodigoEnf());
            
            pst.execute();
            JOptionPane.showMessageDialog(null,"Dados alterados com Sucesso!!");
        } catch (SQLException ex) {
            JOptionPane.showMessageDialog(null,"Erro ao alterar Dados !! /n Erro "+ex);
        }
        
        
        
      conex.desconecta();
     }
     public void Excluir(BeansEnfermeiros mod){
     conex.conexao();
        try {
      
            PreparedStatement pst = conex.con.prepareStatement("delete from enfermeiro where enf_cod=?");
            pst.setInt(1,mod.getCodigoEnf());
            pst.execute();
            JOptionPane.showMessageDialog(null,"Dados excluidos com sucesso !! ");
        } catch (SQLException ex) {
           JOptionPane.showMessageDialog(null,"Erro ao excluir Dados !! /n Erro "+ex);
        }
     
     
     
     conex.desconecta();
     }
     public BeansEnfermeiros buscaEnf(BeansEnfermeiros mod ){
       conex.conexao();
       conex.executaSql("select *from enfermeiro where enf_nome like'%"+mod.getPesquisa()+"%'" );
        try {
            conex.rs.first();
            mod.setCodigoEnf(conex.rs.getInt("enf_cod"));
            mod.setNomeEnf(conex.rs.getString("enf_nome"));
            mod.setCorenEnf(conex.rs.getInt("enf_coren"));
            mod.setSetorEnf(conex.rs.getString("enf_setor"));
            mod.setTurnoEnf(conex.rs.getString("enf_turno"));
            
            
            
        } catch (SQLException ex) {
            JOptionPane.showMessageDialog(null, "Dados não encontrados ou \nDigitados de forma diferente do banco de dados \nVerifique por favor!!! ");
        }

       conex.desconecta();
        return mod;
     }
}
