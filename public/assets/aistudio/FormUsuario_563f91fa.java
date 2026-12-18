/*
 * To change this license header, choose License Headers in Project Properties.
 * To change this template file, choose Tools | Templates
 * and open the template in the editor.
 */
package Visao;

import ModeloBeans.BeansUsuario;
import ModeloBeans.ModeloTabela;
import ModeloConnection.conexaoBD;
import ModeloDAO.DaoUsuario;
import java.sql.SQLException;
import java.util.ArrayList;
import javax.swing.JOptionPane;
import javax.swing.ListSelectionModel;

/**
 *
 * @author wgmnt
 */
public class FormUsuario extends javax.swing.JFrame {

    BeansUsuario mod = new BeansUsuario();
    DaoUsuario dao =new DaoUsuario();
    conexaoBD conex =new conexaoBD();
    int flag =0;
    
    public FormUsuario() {
        
        initComponents();
        preencherTabela("Select *from usuario order by usu_cod");
    }

  
    @SuppressWarnings("unchecked")
    // <editor-fold defaultstate="collapsed" desc="Generated Code">//GEN-BEGIN:initComponents
    private void initComponents() {

        jPanel1 = new javax.swing.JPanel();
        jLabel2 = new javax.swing.JLabel();
        jLabel3 = new javax.swing.JLabel();
        jLabel4 = new javax.swing.JLabel();
        jLabel5 = new javax.swing.JLabel();
        jLabel6 = new javax.swing.JLabel();
        jTextFieldNomeUsuario = new javax.swing.JTextField();
        jScrollPane1 = new javax.swing.JScrollPane();
        jTableUsuario = new javax.swing.JTable();
        jTextFieldUsuario = new javax.swing.JTextField();
        jPasswordFieldSenha = new javax.swing.JPasswordField();
        jPasswordFieldConfirmaSenha = new javax.swing.JPasswordField();
        jComboBoxTipo = new javax.swing.JComboBox<>();
        jButtonNovo = new javax.swing.JButton();
        jButtonSalvar = new javax.swing.JButton();
        jButtonCancelar = new javax.swing.JButton();
        jButtonAlterar = new javax.swing.JButton();
        jButtonExcluir = new javax.swing.JButton();
        jTextFieldPesquisar = new javax.swing.JTextField();
        jButtonBuscar = new javax.swing.JButton();
        jLabel7 = new javax.swing.JLabel();
        jTextFieldCodUsu = new javax.swing.JTextField();
        jLabel1 = new javax.swing.JLabel();

        setDefaultCloseOperation(javax.swing.WindowConstants.DISPOSE_ON_CLOSE);

        jPanel1.setBorder(javax.swing.BorderFactory.createEtchedBorder());

        jLabel2.setText("Nome");

        jLabel3.setText("Usuário");

        jLabel4.setText("Senha");

        jLabel5.setText("Confirmar Senha");

        jLabel6.setText("Tipo de Usuário");

        jTextFieldNomeUsuario.setEnabled(false);

        jTableUsuario.setModel(new javax.swing.table.DefaultTableModel(
            new Object [][] {
                {},
                {},
                {},
                {}
            },
            new String [] {

            }
        ));
        jTableUsuario.addMouseListener(new java.awt.event.MouseAdapter() {
            public void mouseClicked(java.awt.event.MouseEvent evt) {
                jTableUsuarioMouseClicked(evt);
            }
        });
        jScrollPane1.setViewportView(jTableUsuario);

        jTextFieldUsuario.setEnabled(false);

        jPasswordFieldSenha.setEnabled(false);

        jPasswordFieldConfirmaSenha.setEnabled(false);

        jComboBoxTipo.setModel(new javax.swing.DefaultComboBoxModel<>(new String[] { "Administrador", "Medico", "Recepcionista" }));
        jComboBoxTipo.setEnabled(false);

        jButtonNovo.setText("Novo");
        jButtonNovo.addActionListener(new java.awt.event.ActionListener() {
            public void actionPerformed(java.awt.event.ActionEvent evt) {
                jButtonNovoActionPerformed(evt);
            }
        });

        jButtonSalvar.setText("Salvar");
        jButtonSalvar.addActionListener(new java.awt.event.ActionListener() {
            public void actionPerformed(java.awt.event.ActionEvent evt) {
                jButtonSalvarActionPerformed(evt);
            }
        });

        jButtonCancelar.setText("Cancelar");
        jButtonCancelar.addActionListener(new java.awt.event.ActionListener() {
            public void actionPerformed(java.awt.event.ActionEvent evt) {
                jButtonCancelarActionPerformed(evt);
            }
        });

        jButtonAlterar.setText("Alterar");
        jButtonAlterar.addActionListener(new java.awt.event.ActionListener() {
            public void actionPerformed(java.awt.event.ActionEvent evt) {
                jButtonAlterarActionPerformed(evt);
            }
        });

        jButtonExcluir.setText("Excluir");
        jButtonExcluir.addActionListener(new java.awt.event.ActionListener() {
            public void actionPerformed(java.awt.event.ActionEvent evt) {
                jButtonExcluirActionPerformed(evt);
            }
        });

        jTextFieldPesquisar.addActionListener(new java.awt.event.ActionListener() {
            public void actionPerformed(java.awt.event.ActionEvent evt) {
                jTextFieldPesquisarActionPerformed(evt);
            }
        });

        jButtonBuscar.setText("Buscar");
        jButtonBuscar.addActionListener(new java.awt.event.ActionListener() {
            public void actionPerformed(java.awt.event.ActionEvent evt) {
                jButtonBuscarActionPerformed(evt);
            }
        });

        jLabel7.setText("Codigo Usuário");

        jTextFieldCodUsu.setEnabled(false);
        jTextFieldCodUsu.addActionListener(new java.awt.event.ActionListener() {
            public void actionPerformed(java.awt.event.ActionEvent evt) {
                jTextFieldCodUsuActionPerformed(evt);
            }
        });

        javax.swing.GroupLayout jPanel1Layout = new javax.swing.GroupLayout(jPanel1);
        jPanel1.setLayout(jPanel1Layout);
        jPanel1Layout.setHorizontalGroup(
            jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.LEADING)
            .addGroup(jPanel1Layout.createSequentialGroup()
                .addGap(48, 48, 48)
                .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.LEADING)
                    .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.LEADING, false)
                        .addGroup(jPanel1Layout.createSequentialGroup()
                            .addComponent(jButtonNovo)
                            .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.RELATED)
                            .addComponent(jButtonSalvar)
                            .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.RELATED)
                            .addComponent(jButtonCancelar)
                            .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.RELATED)
                            .addComponent(jButtonAlterar)
                            .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.RELATED)
                            .addComponent(jButtonExcluir))
                        .addGroup(jPanel1Layout.createSequentialGroup()
                            .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.TRAILING)
                                .addComponent(jLabel6)
                                .addComponent(jLabel5))
                            .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.RELATED)
                            .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.LEADING)
                                .addComponent(jComboBoxTipo, 0, javax.swing.GroupLayout.DEFAULT_SIZE, Short.MAX_VALUE)
                                .addGroup(jPanel1Layout.createSequentialGroup()
                                    .addComponent(jPasswordFieldConfirmaSenha, javax.swing.GroupLayout.PREFERRED_SIZE, 140, javax.swing.GroupLayout.PREFERRED_SIZE)
                                    .addGap(0, 0, Short.MAX_VALUE)))))
                    .addGroup(jPanel1Layout.createSequentialGroup()
                        .addComponent(jLabel4)
                        .addGap(56, 56, 56)
                        .addComponent(jPasswordFieldSenha, javax.swing.GroupLayout.PREFERRED_SIZE, 139, javax.swing.GroupLayout.PREFERRED_SIZE))
                    .addGroup(jPanel1Layout.createSequentialGroup()
                        .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.LEADING)
                            .addGroup(jPanel1Layout.createSequentialGroup()
                                .addComponent(jLabel3)
                                .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.RELATED)
                                .addComponent(jTextFieldUsuario, javax.swing.GroupLayout.PREFERRED_SIZE, 240, javax.swing.GroupLayout.PREFERRED_SIZE)
                                .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.UNRELATED)
                                .addComponent(jButtonBuscar))
                            .addGroup(jPanel1Layout.createSequentialGroup()
                                .addComponent(jLabel2)
                                .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.RELATED)
                                .addComponent(jTextFieldNomeUsuario, javax.swing.GroupLayout.PREFERRED_SIZE, 249, javax.swing.GroupLayout.PREFERRED_SIZE)
                                .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.UNRELATED)
                                .addComponent(jLabel7)))
                        .addGap(18, 18, 18)
                        .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.LEADING)
                            .addComponent(jTextFieldPesquisar, javax.swing.GroupLayout.PREFERRED_SIZE, 179, javax.swing.GroupLayout.PREFERRED_SIZE)
                            .addComponent(jTextFieldCodUsu, javax.swing.GroupLayout.PREFERRED_SIZE, 70, javax.swing.GroupLayout.PREFERRED_SIZE)))
                    .addComponent(jScrollPane1, javax.swing.GroupLayout.PREFERRED_SIZE, 429, javax.swing.GroupLayout.PREFERRED_SIZE))
                .addGap(55, 55, Short.MAX_VALUE))
        );
        jPanel1Layout.setVerticalGroup(
            jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.LEADING)
            .addGroup(jPanel1Layout.createSequentialGroup()
                .addGap(26, 26, 26)
                .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.BASELINE)
                    .addComponent(jLabel2)
                    .addComponent(jTextFieldNomeUsuario, javax.swing.GroupLayout.PREFERRED_SIZE, javax.swing.GroupLayout.DEFAULT_SIZE, javax.swing.GroupLayout.PREFERRED_SIZE)
                    .addComponent(jLabel7)
                    .addComponent(jTextFieldCodUsu, javax.swing.GroupLayout.PREFERRED_SIZE, javax.swing.GroupLayout.DEFAULT_SIZE, javax.swing.GroupLayout.PREFERRED_SIZE))
                .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.UNRELATED)
                .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.BASELINE)
                    .addComponent(jLabel3)
                    .addComponent(jTextFieldUsuario, javax.swing.GroupLayout.PREFERRED_SIZE, javax.swing.GroupLayout.DEFAULT_SIZE, javax.swing.GroupLayout.PREFERRED_SIZE)
                    .addComponent(jButtonBuscar)
                    .addComponent(jTextFieldPesquisar, javax.swing.GroupLayout.PREFERRED_SIZE, javax.swing.GroupLayout.DEFAULT_SIZE, javax.swing.GroupLayout.PREFERRED_SIZE))
                .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.UNRELATED)
                .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.BASELINE)
                    .addComponent(jLabel4)
                    .addComponent(jPasswordFieldSenha, javax.swing.GroupLayout.PREFERRED_SIZE, javax.swing.GroupLayout.DEFAULT_SIZE, javax.swing.GroupLayout.PREFERRED_SIZE))
                .addGap(5, 5, 5)
                .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.BASELINE)
                    .addComponent(jLabel5)
                    .addComponent(jPasswordFieldConfirmaSenha, javax.swing.GroupLayout.PREFERRED_SIZE, javax.swing.GroupLayout.DEFAULT_SIZE, javax.swing.GroupLayout.PREFERRED_SIZE))
                .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.UNRELATED)
                .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.BASELINE)
                    .addComponent(jLabel6)
                    .addComponent(jComboBoxTipo, javax.swing.GroupLayout.PREFERRED_SIZE, javax.swing.GroupLayout.DEFAULT_SIZE, javax.swing.GroupLayout.PREFERRED_SIZE))
                .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.UNRELATED)
                .addGroup(jPanel1Layout.createParallelGroup(javax.swing.GroupLayout.Alignment.BASELINE)
                    .addComponent(jButtonNovo)
                    .addComponent(jButtonSalvar)
                    .addComponent(jButtonCancelar)
                    .addComponent(jButtonAlterar)
                    .addComponent(jButtonExcluir))
                .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.UNRELATED)
                .addComponent(jScrollPane1, javax.swing.GroupLayout.PREFERRED_SIZE, 220, javax.swing.GroupLayout.PREFERRED_SIZE)
                .addContainerGap(20, Short.MAX_VALUE))
        );

        jLabel1.setFont(new java.awt.Font("Tahoma", 1, 18)); // NOI18N
        jLabel1.setHorizontalAlignment(javax.swing.SwingConstants.CENTER);
        jLabel1.setText("Cadastro de Usuários ");

        javax.swing.GroupLayout layout = new javax.swing.GroupLayout(getContentPane());
        getContentPane().setLayout(layout);
        layout.setHorizontalGroup(
            layout.createParallelGroup(javax.swing.GroupLayout.Alignment.LEADING)
            .addGroup(layout.createSequentialGroup()
                .addGroup(layout.createParallelGroup(javax.swing.GroupLayout.Alignment.LEADING)
                    .addGroup(layout.createSequentialGroup()
                        .addGap(246, 246, 246)
                        .addComponent(jLabel1, javax.swing.GroupLayout.PREFERRED_SIZE, 245, javax.swing.GroupLayout.PREFERRED_SIZE))
                    .addGroup(layout.createSequentialGroup()
                        .addGap(38, 38, 38)
                        .addComponent(jPanel1, javax.swing.GroupLayout.PREFERRED_SIZE, javax.swing.GroupLayout.DEFAULT_SIZE, javax.swing.GroupLayout.PREFERRED_SIZE)))
                .addContainerGap(javax.swing.GroupLayout.DEFAULT_SIZE, Short.MAX_VALUE))
        );
        layout.setVerticalGroup(
            layout.createParallelGroup(javax.swing.GroupLayout.Alignment.LEADING)
            .addGroup(layout.createSequentialGroup()
                .addComponent(jLabel1, javax.swing.GroupLayout.PREFERRED_SIZE, 25, javax.swing.GroupLayout.PREFERRED_SIZE)
                .addPreferredGap(javax.swing.LayoutStyle.ComponentPlacement.RELATED)
                .addComponent(jPanel1, javax.swing.GroupLayout.PREFERRED_SIZE, javax.swing.GroupLayout.DEFAULT_SIZE, javax.swing.GroupLayout.PREFERRED_SIZE)
                .addContainerGap(55, Short.MAX_VALUE))
        );

        setSize(new java.awt.Dimension(730, 581));
        setLocationRelativeTo(null);
    }// </editor-fold>//GEN-END:initComponents

    private void jButtonNovoActionPerformed(java.awt.event.ActionEvent evt) {//GEN-FIRST:event_jButtonNovoActionPerformed
       flag=1;
       // inseri novo registro 
       jTextFieldNomeUsuario.setEnabled(true);
       jTextFieldUsuario.setEnabled(true);
       jComboBoxTipo.setEnabled(true);
       jPasswordFieldSenha.setEnabled(true);
       jPasswordFieldConfirmaSenha.setEnabled(true);
       //limpa campos apos evento botão novo 
       jTextFieldCodUsu.setText("");
       jTextFieldNomeUsuario.setText("");
       jTextFieldUsuario.setText("");
       jTextFieldPesquisar.setText("");
       jPasswordFieldSenha.setText("");
       jPasswordFieldConfirmaSenha.setText("");
       // bloqueia Botoes 
       jButtonAlterar.setEnabled(false);
       jButtonNovo.setEnabled(false);
       jButtonCancelar.setEnabled(true);
       jButtonExcluir.setEnabled(false);
       jButtonBuscar.setEnabled(false);
       jButtonSalvar.setEnabled(true);
       jTextFieldPesquisar.setEnabled(false);
       
       preencherTabela("Select *from usuario order by usu_cod");
       
    }//GEN-LAST:event_jButtonNovoActionPerformed

    private void jButtonSalvarActionPerformed(java.awt.event.ActionEvent evt) {//GEN-FIRST:event_jButtonSalvarActionPerformed
     //evento salvar- erro caso nao tenha preenchido os jtext
     if (jTextFieldNomeUsuario.getText().isEmpty()){
     JOptionPane.showMessageDialog(null,"Preencha um nome de Usuario para continuar!!");
     jTextFieldNomeUsuario.requestFocus();
     }else if(jTextFieldUsuario.getText().isEmpty()){
     JOptionPane.showMessageDialog(null,"Preencha um nome de Usuario de Sistema para continuar!!");
     jTextFieldUsuario.requestFocus();
     }else if (jPasswordFieldSenha.getText().isEmpty()){
     JOptionPane.showMessageDialog(null,"Preencha a Senha para continuar!!");
     jPasswordFieldSenha.requestFocus();

     preencherTabela("Select *from usuario order by usu_cod");
     }else      
     if(flag ==1){
        //passa os parametros para salvar 
      mod.setUsuNome(jTextFieldNomeUsuario.getText());
      mod.setUsuNomeusu(jTextFieldUsuario.getText());
      mod.setUsuTipo((String) jComboBoxTipo.getSelectedItem());
      mod.setUsuSenha(jPasswordFieldSenha.getText());
      dao.Salvar(mod);
      //limpa campos 
      jTextFieldNomeUsuario.setText("");
      jTextFieldUsuario.setText("");
      jPasswordFieldSenha.setText("");
      jPasswordFieldConfirmaSenha.setText("");
      //bloqueia e habilita botoes
      jTextFieldNomeUsuario.setEnabled(false);
      jTextFieldUsuario.setEnabled(false);
      jComboBoxTipo.setEnabled(false);
      jPasswordFieldSenha.setEnabled(false);
      jPasswordFieldConfirmaSenha.setEnabled(false);
      jButtonSalvar.setEnabled(true);
      jButtonNovo.setEnabled(true);
      jButtonAlterar.setEnabled(false);
      jButtonCancelar.setEnabled(true);
      jButtonExcluir.setEnabled(false);
      jButtonBuscar.setEnabled(true);
      jTextFieldPesquisar.setEnabled(true);
      
      preencherTabela("Select *from usuario order by usu_cod");
      }
     else{
      mod.setUsuCod(Integer.parseInt( jTextFieldCodUsu.getText()));
      mod.setUsuNome(jTextFieldNomeUsuario.getText());
      mod.setUsuNomeusu(jTextFieldUsuario.getText());
      mod.setUsuTipo((String) jComboBoxTipo.getSelectedItem());
      mod.setUsuSenha(jPasswordFieldSenha.getText());
      dao.alterar(mod);
      
      preencherTabela("Select *from usuario order by usu_cod");
       
      jTextFieldNomeUsuario.setText("");
      jTextFieldUsuario.setText("");
      jPasswordFieldSenha.setText("");
      jPasswordFieldConfirmaSenha.setText("");
      //
      jTextFieldNomeUsuario.setEnabled(false);
      jTextFieldUsuario.setEnabled(false);
      jComboBoxTipo.setEnabled(false);
      jPasswordFieldSenha.setEnabled(false);
      jPasswordFieldConfirmaSenha.setEnabled(false);
      jButtonSalvar.setEnabled(true);
      
      preencherTabela("Select *from usuario order by usu_cod");
     }
    }//GEN-LAST:event_jButtonSalvarActionPerformed

    private void jButtonBuscarActionPerformed(java.awt.event.ActionEvent evt) {//GEN-FIRST:event_jButtonBuscarActionPerformed
    //parametros de busca  
        
    mod.setPesquisa(jTextFieldPesquisar.getText());
     BeansUsuario model = dao.buscaUsuario(mod);
     jTextFieldCodUsu.setText(String.valueOf(model.getUsuCod()));
     jTextFieldNomeUsuario.setText(model.getUsuNomeusu());
     jTextFieldUsuario.setText(model.getUsuNome());
     jPasswordFieldSenha.setText(model.getUsuSenha());
     jPasswordFieldConfirmaSenha.setText(model.getUsuSenha());
     jComboBoxTipo.setSelectedItem(model.getUsuTipo());
     
     preencherTabela("select *from usuario where usu_nome like'%"+mod.getPesquisa()+"%'" );
     jTextFieldPesquisar.setText("");
     jButtonAlterar.setEnabled(true);
     jButtonExcluir.setEnabled(true);
     jButtonNovo.setEnabled(false);
     jButtonSalvar.setEnabled(true);
     
     
     
  
 
    }//GEN-LAST:event_jButtonBuscarActionPerformed

    private void jButtonAlterarActionPerformed(java.awt.event.ActionEvent evt) {//GEN-FIRST:event_jButtonAlterarActionPerformed
    flag=2;
    jTextFieldNomeUsuario.setEnabled(true);
    jTextFieldUsuario.setEnabled(true);
    jComboBoxTipo.setEnabled(true);
    jPasswordFieldSenha.setEnabled(true);
    jPasswordFieldConfirmaSenha.setEnabled(true);
    }//GEN-LAST:event_jButtonAlterarActionPerformed

    private void jButtonExcluirActionPerformed(java.awt.event.ActionEvent evt) {//GEN-FIRST:event_jButtonExcluirActionPerformed
     int resposta =0;
      resposta = JOptionPane.showConfirmDialog(rootPane, "realmente quer excluir esses dados");
      if (resposta == JOptionPane.YES_OPTION){
      mod.setUsuCod(Integer.parseInt(jTextFieldCodUsu.getText()));
      dao.Excluir(mod);
      }
     preencherTabela("Select *from usuario order by usu_cod ");
       jTextFieldCodUsu.setText("");
       jTextFieldNomeUsuario.setText("");
       jTextFieldUsuario.setText("");
       jTextFieldPesquisar.setText("");
       jPasswordFieldSenha.setText("");
       jPasswordFieldConfirmaSenha.setText("");
    }//GEN-LAST:event_jButtonExcluirActionPerformed

    private void jTableUsuarioMouseClicked(java.awt.event.MouseEvent evt) {//GEN-FIRST:event_jTableUsuarioMouseClicked
          String nome_usuario =""+jTableUsuario.getValueAt(jTableUsuario.getSelectedRow(),1);
      conex.conexao();
      conex.executaSql("select *from usuario where usu_nomeusu='"+ nome_usuario+"'");
        try {
            conex.rs.first();
            jTextFieldCodUsu.setText(String.valueOf(conex.rs.getInt("usu_cod")));
            jTextFieldNomeUsuario.setText(conex.rs.getString("usu_nomeusu"));
            jTextFieldUsuario.setText(conex.rs.getString("usu_nome"));
            jPasswordFieldSenha.setText(conex.rs.getString("usu_senha"));
            jPasswordFieldConfirmaSenha.setText(conex.rs.getString("usu_senha"));
            jComboBoxTipo.setSelectedItem(conex.rs.getString("usu_tipo"));
        } catch (SQLException ex) {
            JOptionPane.showMessageDialog(null, "erro ao selecionar dados1!!\n"+ex);
        }
      
      conex.desconecta();
    }//GEN-LAST:event_jTableUsuarioMouseClicked

    private void jButtonCancelarActionPerformed(java.awt.event.ActionEvent evt) {//GEN-FIRST:event_jButtonCancelarActionPerformed
      // inseri novo registro 
       jTextFieldNomeUsuario.setEnabled(false);
       jTextFieldUsuario.setEnabled(false);
       jComboBoxTipo.setEnabled(false);
       jPasswordFieldSenha.setEnabled(false);
       jPasswordFieldConfirmaSenha.setEnabled(false);
       //limpa campos apos evento botão novo 
       jTextFieldCodUsu.setText("");
       jTextFieldNomeUsuario.setText("");
       jTextFieldUsuario.setText("");
       jTextFieldPesquisar.setText("");
       jPasswordFieldSenha.setText("");
       jPasswordFieldConfirmaSenha.setText("");
       // bloqueia Botoes 
       jButtonAlterar.setEnabled(false);
       jButtonNovo.setEnabled(true);
       jButtonExcluir.setEnabled(false);
       jButtonBuscar.setEnabled(true);
       jButtonSalvar.setEnabled(false);
       jTextFieldPesquisar.setEnabled(true);
    }//GEN-LAST:event_jButtonCancelarActionPerformed

    private void jTextFieldCodUsuActionPerformed(java.awt.event.ActionEvent evt) {//GEN-FIRST:event_jTextFieldCodUsuActionPerformed
        // TODO add your handling code here:
    }//GEN-LAST:event_jTextFieldCodUsuActionPerformed

    private void jTextFieldPesquisarActionPerformed(java.awt.event.ActionEvent evt) {//GEN-FIRST:event_jTextFieldPesquisarActionPerformed
       
    }//GEN-LAST:event_jTextFieldPesquisarActionPerformed
public void preencherTabela(String Sql){
       ArrayList dados = new ArrayList();
       String[] colunas=new String[]{"ID","Nick Usuario","Nome","Tipo"};
       conex.conexao();
       conex.executaSql(Sql);
       try {
         conex.rs.first();
       do{
            dados.add(new Object[]{conex.rs.getInt("usu_cod"),conex.rs.getString("usu_nomeusu"),conex.rs.getString("usu_nome"),conex.rs.getString("usu_tipo")});
       }while(conex.rs.next());        
       
       } catch (SQLException ex) {
           JOptionPane.showMessageDialog(rootPane,"Dados não localizados \n insira dados novamente");
       }
       ModeloTabela modelo =new ModeloTabela(dados, colunas);
       jTableUsuario.setModel(modelo);
       jTableUsuario.getColumnModel().getColumn(0).setPreferredWidth(40);
       jTableUsuario.getColumnModel().getColumn(0).setResizable(false);
       jTableUsuario.getColumnModel().getColumn(1).setPreferredWidth(100);
       jTableUsuario.getColumnModel().getColumn(1).setResizable(false);
       jTableUsuario.getColumnModel().getColumn(2).setPreferredWidth(180);
       jTableUsuario.getColumnModel().getColumn(2).setResizable(false);
       jTableUsuario.getColumnModel().getColumn(3).setPreferredWidth(100);
       jTableUsuario.getColumnModel().getColumn(3).setResizable(false);
       jTableUsuario.getTableHeader().setReorderingAllowed(false);
       jTableUsuario.setAutoResizeMode(jTableUsuario.AUTO_RESIZE_OFF);
       jTableUsuario.setSelectionMode(ListSelectionModel.SINGLE_SELECTION);
       conex.desconecta();
       
   }
    /**
     * @param args the command line arguments
     */
    public static void main(String args[]) {
        /* Set the Nimbus look and feel */
        //<editor-fold defaultstate="collapsed" desc=" Look and feel setting code (optional) ">
        /* If Nimbus (introduced in Java SE 6) is not available, stay with the default look and feel.
         * For details see http://download.oracle.com/javase/tutorial/uiswing/lookandfeel/plaf.html 
         */
        try {
            for (javax.swing.UIManager.LookAndFeelInfo info : javax.swing.UIManager.getInstalledLookAndFeels()) {
                if ("Nimbus".equals(info.getName())) {
                    javax.swing.UIManager.setLookAndFeel(info.getClassName());
                    break;
                }
            }
        } catch (ClassNotFoundException ex) {
            java.util.logging.Logger.getLogger(FormUsuario.class.getName()).log(java.util.logging.Level.SEVERE, null, ex);
        } catch (InstantiationException ex) {
            java.util.logging.Logger.getLogger(FormUsuario.class.getName()).log(java.util.logging.Level.SEVERE, null, ex);
        } catch (IllegalAccessException ex) {
            java.util.logging.Logger.getLogger(FormUsuario.class.getName()).log(java.util.logging.Level.SEVERE, null, ex);
        } catch (javax.swing.UnsupportedLookAndFeelException ex) {
            java.util.logging.Logger.getLogger(FormUsuario.class.getName()).log(java.util.logging.Level.SEVERE, null, ex);
        }
        //</editor-fold>

        /* Create and display the form */
        java.awt.EventQueue.invokeLater(new Runnable() {
            public void run() {
                new FormUsuario().setVisible(true);
            }
        });
    }

    // Variables declaration - do not modify//GEN-BEGIN:variables
    private javax.swing.JButton jButtonAlterar;
    private javax.swing.JButton jButtonBuscar;
    private javax.swing.JButton jButtonCancelar;
    private javax.swing.JButton jButtonExcluir;
    private javax.swing.JButton jButtonNovo;
    private javax.swing.JButton jButtonSalvar;
    private javax.swing.JComboBox<String> jComboBoxTipo;
    private javax.swing.JLabel jLabel1;
    private javax.swing.JLabel jLabel2;
    private javax.swing.JLabel jLabel3;
    private javax.swing.JLabel jLabel4;
    private javax.swing.JLabel jLabel5;
    private javax.swing.JLabel jLabel6;
    private javax.swing.JLabel jLabel7;
    private javax.swing.JPanel jPanel1;
    private javax.swing.JPasswordField jPasswordFieldConfirmaSenha;
    private javax.swing.JPasswordField jPasswordFieldSenha;
    private javax.swing.JScrollPane jScrollPane1;
    private javax.swing.JTable jTableUsuario;
    private javax.swing.JTextField jTextFieldCodUsu;
    private javax.swing.JTextField jTextFieldNomeUsuario;
    private javax.swing.JTextField jTextFieldPesquisar;
    private javax.swing.JTextField jTextFieldUsuario;
    // End of variables declaration//GEN-END:variables
}
