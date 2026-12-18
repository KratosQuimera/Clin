/*
 * To change this license header, choose License Headers in Project Properties.
 * To change this template file, choose Tools | Templates
 * and open the template in the editor.
 */
package ModeloDAO;


import ModeloBeans.BeansUsuario;
import ModeloConnection.conexaoBD;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import javax.swing.JOptionPane;


public class DaoUsuario {
     conexaoBD conex = new conexaoBD();
    BeansUsuario mod = new BeansUsuario();
    
    public void Salvar( BeansUsuario mod){
        conex.conexao();
        try {
            PreparedStatement pst = conex.con.prepareStatement("insert into usuario(usu_nomeusu,usu_nome,usu_senha,usu_tipo)values(?,?,?,?)");
            pst.setString(1,mod.getUsuNomeusu());
            pst.setString(2,mod.getUsuNome());
            pst.setString(3,mod.getUsuSenha());
            pst.setString(4,mod.getUsuTipo());
            pst.execute();       
            JOptionPane.showMessageDialog(null, "Usuario inserido com Sucesso !!");
        } catch (SQLException ex) {
            JOptionPane.showMessageDialog(null, " Usuario não inserido !! \n erro" +ex);
            
        }
   
        conex.desconecta();
    }
        public void alterar(BeansUsuario mod){
        conex.conexao();
        try {
            PreparedStatement pst = conex.con.prepareStatement("update usuario set usu_nome=?,usu_nomeusu=?,usu_senha=?,usu_tipo=? where usu_cod=?");
            pst.setString(1,mod.getUsuNomeusu());
            pst.setString(2,mod.getUsuNome());
            pst.setString(3,mod.getUsuSenha());
            pst.setString(4,mod.getUsuTipo());
            pst.setInt(5,mod.getUsuCod());
            pst.execute();
            JOptionPane.showMessageDialog(null,"Usuarios alterados com Sucesso!!");
        } catch (SQLException ex) {
            JOptionPane.showMessageDialog(null,"Erro ao alterar Dados2 !! /n Erro "+ex);
        }
        
        
        
      conex.desconecta();
     
  
    }
     public BeansUsuario buscaUsuario(BeansUsuario mod ){
       conex.conexao();
       conex.executaSql("select *from usuario where usu_nome like'%"+mod.getPesquisa()+"%'" );
        try {
            conex.rs.first();
            mod.setUsuCod(conex.rs.getInt("usu_cod"));
            mod.setUsuNomeusu(conex.rs.getString("usu_nomeusu"));
            mod.setUsuNome(conex.rs.getString("usu_nome"));
            mod.setUsuSenha(conex.rs.getString("usu_senha"));
            mod.setUsuTipo(conex.rs.getString("usu_tipo"));
            
            
        } catch (SQLException ex) {
            JOptionPane.showMessageDialog(null, "Usuario não cadastrado \nVerifique por favor!!! ");
        }

       conex.desconecta();
        return mod;


   }
    public void Excluir(BeansUsuario mod){
     conex.conexao();
        try {
      
            PreparedStatement pst = conex.con.prepareStatement("delete from usuario where usu_cod=?");
            pst.setInt(1,mod.getUsuCod());
            pst.execute();
            JOptionPane.showMessageDialog(null,"Dados excluidos com sucesso !! ");
        } catch (SQLException ex) {
           JOptionPane.showMessageDialog(null,"Erro ao excluir Dados !! /n Erro "+ex);
        }
     
     
     
     conex.desconecta();
    }  
}
    

