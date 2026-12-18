/*
 * To change this license header, choose License Headers in Project Properties.
 * To change this template file, choose Tools | Templates
 * and open the template in the editor.
 */
package ModeloBeans;


public class BeansUsuario {
    private Integer UsuCod;
    private String UsuNomeusu;
    private String UsuNome;
    private String UsuTipo;
    private String UsuSenha;
    private String Pesquisa;

  

    public String getUsuNomeusu() {
        return UsuNomeusu;
    }

    public String getUsuNome() {
        return UsuNome;
    }

    public String getUsuTipo() {
        return UsuTipo;
    }

    public String getUsuSenha() {
        return UsuSenha;
    }

    public String getPesquisa() {
        return Pesquisa;
    }

    
    public void setUsuNomeusu(String UsuNomeusu) {
        this.UsuNomeusu = UsuNomeusu;
    }

    public void setUsuNome(String UsuNome) {
        this.UsuNome = UsuNome;
    }

    public void setUsuTipo(String UsuTipo) {
        this.UsuTipo = UsuTipo;
    }

    public void setUsuSenha(String UsuSenha) {
        this.UsuSenha = UsuSenha;
    }

    public void setPesquisa(String Pesquisa) {
        this.Pesquisa = Pesquisa;
    }

    public Integer getUsuCod() {
        return UsuCod;
    }

    public void setUsuCod(Integer UsuCod) {
        this.UsuCod = UsuCod;
    }
}
