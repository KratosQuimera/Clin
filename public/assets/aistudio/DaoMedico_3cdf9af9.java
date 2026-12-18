/*
 * To change this license header, choose License Headers in Project Properties.
 * To change this template file, choose Tools | Templates
 * and open the template in the editor.
 */
package ModeloDAO;

import ModeloConnection.conexaoBD;
import ModeloBeans.BeansMedico;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.util.logging.Level;
import java.util.logging.Logger;
import javax.swing.JOptionPane;


public class DaoMedico {
    conexaoBD conex = new conexaoBD();
    BeansMedico mod = new BeansMedico();
    
    public void Salvar( BeansMedico mod){
        conex.conexao();
        try {
            PreparedStatement pst = conex.con.prepareStatement("insert into medico(nome_medico,especialidade_medico,crm_medico)values(?,?,?)");
            pst.setString(1,mod.getNome());
            pst.setString(2,mod.getEpecialidade());
            pst.setInt(3,mod.getCrm());
            pst.execute();       
            JOptionPane.showMessageDialog(null, "Dados inseridos com Sucesso !!");
        } catch (SQLException ex) {
            JOptionPane.showMessageDialog(null, "Dados não inseridos !! \n erro" +ex);
            Logger.getLogger(DaoMedico.class.getName()).log(Level.SEVERE, null, ex);
        }
   
        conex.desconecta();
  
    }
    
     public void Editar(BeansMedico mod){
        conex.conexao();
        try {
            PreparedStatement pst = conex.con.prepareStatement("update medico set nome_medico=?,especialidade_medico=?,crm_medico=? where cod_medico=?");
            pst.setString(1,mod.getNome());
            pst.setString(2,mod.getEpecialidade());
            pst.setInt(3,mod.getCrm());
            pst.setInt(4,mod.getCodigo());
            pst.execute();
            JOptionPane.showMessageDialog(null,"Dados alterados com Sucesso!!");
        } catch (SQLException ex) {
            JOptionPane.showMessageDialog(null,"Erro ao alterar Dados !! /n Erro "+ex);
        }
        
        
        
      conex.desconecta();
     }
     public void Excluir(BeansMedico mod){
     conex.conexao();
        try {
      
            PreparedStatement pst = conex.con.prepareStatement("delete from medico where cod_medico=?");
            pst.setInt(1,mod.getCodigo());
            pst.execute();
            JOptionPane.showMessageDialog(null,"Dados excluidos com sucesso !! ");
        } catch (SQLException ex) {
           JOptionPane.showMessageDialog(null,"Erro ao excluir Dados !! /n Erro "+ex);
        }
     
     
     
     conex.desconecta();
     }
    
   public BeansMedico buscaMedico(BeansMedico mod ){
       conex.conexao();
       conex.executaSql("select *from medico where nome_medico like'%"+mod.getPesquisa()+"%'" );
        try {
            conex.rs.first();
            mod.setCodigo(conex.rs.getInt("cod_medico"));
            mod.setNome(conex.rs.getString("nome_medico"));
            mod.setEpecialidade(conex.rs.getString("especialidade_medico"));
            mod.setCrm(conex.rs.getInt("crm_medico"));
            
            
        } catch (SQLException ex) {
            JOptionPane.showMessageDialog(null, "Dados não encontrados ou \nDigitados de forma diferente do banco de dados \nVerifique por favor!!! ");
        }

       conex.desconecta();
        return mod;


   }
    
}
