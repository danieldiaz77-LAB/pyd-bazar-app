//go:build e2e

package e2e

import (
	"context"
	"errors"
	"io"
	"net"
	"net/http"
	"net/http/httptest"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func ejecutarBinario(t *testing.T, binario string, variables map[string]string, correcto bool, args ...string) string {
	t.Helper()
	ctx, cancelar := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancelar()
	ruta := os.Getenv(binario)
	if ruta == "" {
		t.Fatalf("falta %s", binario)
	}
	if _, err := os.Stat(ruta); err != nil {
		t.Fatal(err)
	}
	cmd := exec.CommandContext(ctx, ruta, args...)
	for _, variable := range os.Environ() {
		clave, _, _ := strings.Cut(variable, "=")
		if _, reemplazada := variables[clave]; !reemplazada {
			cmd.Env = append(cmd.Env, variable)
		}
	}
	for clave, valor := range variables {
		cmd.Env = append(cmd.Env, clave+"="+valor)
	}
	salida, err := cmd.CombinedOutput()
	if ctx.Err() != nil {
		t.Fatalf("proceso no terminó: %s", salida)
	}
	var salidaProceso *exec.ExitError
	if err != nil && !errors.As(err, &salidaProceso) {
		t.Fatalf("no se pudo ejecutar el binario: %v", err)
	}
	if (err == nil) != correcto {
		t.Fatalf("éxito esperado=%v, error=%v: %s", correcto, err, salida)
	}
	return string(salida)
}
func consultar(t *testing.T, ruta string, codigo int) string {
	t.Helper()
	cliente := http.Client{Timeout: 7 * time.Second}
	r, err := cliente.Get("http://127.0.0.1:8080" + ruta)
	if err != nil {
		t.Fatal(err)
	}
	defer r.Body.Close()
	datos, err := io.ReadAll(r.Body)
	if err != nil {
		t.Fatal(err)
	}
	if r.StatusCode != codigo {
		t.Fatalf("%s: esperado %d, recibido %d: %s", ruta, codigo, r.StatusCode, datos)
	}
	return string(datos)
}
func TestRechazosDeArranque(t *testing.T) {
	ejecutarBinario(t, "WEB_E2E_BINARY", map[string]string{"BACKEND_URL": "invalido", "STATIC_DIR": ""}, false)
	ejecutarBinario(t, "WEB_E2E_BINARY", map[string]string{"BACKEND_URL": "http://localhost:8081", "STATIC_DIR": filepath.Join(t.TempDir(), "ausente")}, false)
}
func TestHealthchecksYConflictoDePuerto(t *testing.T) {
	for _, estado := range []int{200, 503} {
		listener, err := net.Listen("tcp", "127.0.0.1:8080")
		if err != nil {
			t.Fatal(err)
		}
		servidor := &http.Server{Handler: http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { w.WriteHeader(estado) }), ReadHeaderTimeout: time.Second}
		go servidor.Serve(listener)
		ejecutarBinario(t, "WEB_E2E_BINARY", nil, estado == 200, "healthcheck")
		if estado == 200 {
			dir := t.TempDir()
			if err := os.WriteFile(filepath.Join(dir, "index.html"), []byte("inicio"), 0600); err != nil {
				t.Fatal(err)
			}
			ejecutarBinario(t, "WEB_E2E_BINARY", map[string]string{"BACKEND_URL": "http://localhost:8081", "STATIC_DIR": dir}, false)
		}
		servidor.Close()
	}
	ejecutarBinario(t, "WEB_E2E_BINARY", nil, false, "healthcheck")
}
func TestBundleSinIndice(t *testing.T) {
	ejecutarBinario(t, "WEB_E2E_BINARY", map[string]string{"BACKEND_URL": "http://localhost:8081", "STATIC_DIR": t.TempDir()}, false)
}
func TestBundleConEnlaceExterno(t *testing.T) {
	dir := t.TempDir()
	externo := filepath.Join(t.TempDir(), "privado.txt")
	for nombre, contenido := range map[string]string{filepath.Join(dir, "index.html"): "inicio", externo: "dato privado"} {
		if err := os.WriteFile(nombre, []byte(contenido), 0600); err != nil {
			t.Fatal(err)
		}
	}
	if err := os.Symlink(externo, filepath.Join(dir, "enlace.txt")); err != nil {
		t.Fatal(err)
	}
	ejecutarBinario(t, "WEB_E2E_BINARY", map[string]string{"BACKEND_URL": "http://localhost:8081", "STATIC_DIR": dir}, false)
}
func TestServidorWebReal(t *testing.T) {
	dir := t.TempDir()
	if err := os.WriteFile(filepath.Join(dir, "index.html"), []byte("inicio"), 0600); err != nil {
		t.Fatal(err)
	}
	if err := os.Mkdir(filepath.Join(dir, "assets"), 0700); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, "assets", "app.js"), []byte("codigo"), 0600); err != nil {
		t.Fatal(err)
	}
	backend := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { w.Write([]byte("backend")) }))
	defer backend.Close()
	cmd := exec.Command(os.Getenv("WEB_E2E_BINARY"))
	cmd.Env = append(os.Environ(), "BACKEND_URL="+backend.URL, "STATIC_DIR="+dir)
	if err := cmd.Start(); err != nil {
		t.Fatal(err)
	}
	defer func() {
		_ = cmd.Process.Signal(os.Interrupt)
		terminado := make(chan error, 1)
		go func() { terminado <- cmd.Wait() }()
		select {
		case err := <-terminado:
			if err != nil {
				t.Error(err)
			}
		case <-time.After(15 * time.Second):
			_ = cmd.Process.Kill()
			t.Error("web no terminó")
		}
	}()
	listo := false
	for i := 0; i < 100; i++ {
		cliente := http.Client{Timeout: time.Second}
		r, err := cliente.Get("http://127.0.0.1:8080/healthz")
		if err == nil {
			r.Body.Close()
			listo = r.StatusCode == 200
			if listo {
				break
			}
		}
		time.Sleep(100 * time.Millisecond)
	}
	if !listo {
		t.Fatal("web no inició")
	}
	for ruta, esperado := range map[string]string{"/ruta-spa": "inicio", "/api/prueba": "backend", "/assets/app.js": "codigo"} {
		cuerpo := consultar(t, ruta, 200)
		if strings.TrimSpace(cuerpo) != esperado {
			t.Fatalf("%s: %s", ruta, cuerpo)
		}
	}
	for _, ruta := range []string{"/../privado", "/%2e%2e/privado", "/assets/%2e%2e/%2e%2e/privado", "/ruta%5cprivada"} {
		consultar(t, ruta, 400)
	}
	consultar(t, "/assets/ausente.js", 404)
	consultar(t, "/assets/%252e%252e/privado", 404)
	for metodo, codigo := range map[string]int{"HEAD": 200, "POST": 405} {
		peticion, _ := http.NewRequest(metodo, "http://127.0.0.1:8080/assets/app.js", nil)
		respuesta, err := http.DefaultClient.Do(peticion)
		if err != nil {
			t.Fatal(err)
		}
		cuerpo, err := io.ReadAll(respuesta.Body)
		respuesta.Body.Close()
		if err != nil || respuesta.StatusCode != codigo {
			t.Fatalf("%s: %v %d", metodo, err, respuesta.StatusCode)
		}
		if metodo == "HEAD" && len(cuerpo) != 0 {
			t.Fatal("HEAD incluyó cuerpo")
		}
	}
	if err := os.WriteFile(filepath.Join(dir, "assets", "app.js"), []byte("reemplazado"), 0600); err != nil {
		t.Fatal(err)
	}
	if consultar(t, "/assets/app.js", 200) != "codigo" {
		t.Fatal("el catálogo cambió después del arranque")
	}
	backend.Close()
	consultar(t, "/api/falla", 502)
}
